// ============================================================================
// 1. PRIMARY REFERENCE POINT VARIABLES (Javier Municipal Hall / MDRRMO)
// ============================================================================
const JAVIER_CENTER_LAT = 10.7820;
const JAVIER_CENTER_LNG = 124.9450;
const INITIAL_ZOOM = 12;

const NEW_MUNI_LAT = 10.79443;
const NEW_MUNI_LNG = 124.93571;

const OLD_MUNI_LAT = 10.79422;
const OLD_MUNI_LNG = 124.93597;

// ============================================================================
// 2. INITIALIZE MAP CENTERED ON JAVIER, LEYTE (REGION VIII)
// ============================================================================
const javierCenter = L.latLng(JAVIER_CENTER_LAT, JAVIER_CENTER_LNG);
const map = L.map("map").setView(javierCenter, INITIAL_ZOOM);

// ============================================================================
// 3. RASTER TILE LAYERS & BASEMAP SWITCHER
// ============================================================================
const topoLayer = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
  maxZoom: 17,
  attribution: "&copy; OpenTopoMap (CC-BY-SA)"
}).addTo(map);

const osmLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors"
});

const satLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 19,
  attribution: "Tiles &copy; Esri"
});

const markersLayer = L.layerGroup().addTo(map);

L.control.layers(
  {
    "Topographic Terrain": topoLayer,
    "Street Map": osmLayer,
    "Satellite Imagery": satLayer
  },
  {
    "Javier Hazards & Evacuation Sites": markersLayer
  },
  { position: "topright" }
).addTo(map);

// ============================================================================
// 4. ICON & POPUP BUILDERS
// ============================================================================
function makeJavierIcon(shapeClass, bgColor, charCode, extraClass, size) {
  const el = document.createElement("div");
  el.className = "jv-marker " + shapeClass + " " + (extraClass || "");
  el.style.width = size + "px";
  el.style.height = size + "px";
  el.style.backgroundColor = bgColor;
  el.textContent = charCode;

  return L.divIcon({
    className: "",
    html: el,
    iconSize: L.point(size, size),
    iconAnchor: L.point(size / 2, size / 2),
    popupAnchor: L.point(0, -size / 2)
  });
}

function makeJavierPopup(badgeColor, badgeText, title, brgy, coordText, notes, nearestText) {
  const box = document.createElement("div");
  box.className = "jv-popup";

  const badge = document.createElement("span");
  badge.className = "jv-pill";
  badge.style.backgroundColor = badgeColor;
  badge.textContent = badgeText;
  box.appendChild(badge);

  const h3 = document.createElement("h3");
  h3.textContent = title;
  box.appendChild(h3);

  const p1 = document.createElement("p");
  p1.textContent = "Barangay: " + brgy + ", Javier, Leyte";
  box.appendChild(p1);

  const p2 = document.createElement("p");
  p2.textContent = "Coordinates: " + coordText;
  box.appendChild(p2);

  const p3 = document.createElement("p");
  p3.textContent = "Details: " + notes;
  box.appendChild(p3);

  if (nearestText) {
    const p4 = document.createElement("p");
    p4.style.marginTop = "6px";
    p4.style.paddingTop = "5px";
    p4.style.borderTop = "1px dashed #cbd5e1";
    p4.style.color = "#0f766e";
    p4.style.fontWeight = "600";
    p4.textContent = "Nearest Evacuation: " + nearestText;
    box.appendChild(p4);
  }

  return box;
}

// ============================================================================
// 5. PLOT PRIMARY REFERENCE POINTS USING L.marker()
// ============================================================================
const newMuniMarker = L.marker(L.latLng(NEW_MUNI_LAT, NEW_MUNI_LNG), {
  icon: makeJavierIcon("jv-cmd", "#e11d48", "\u2691", "", 30)
}).addTo(map);

newMuniMarker.bindPopup(
  makeJavierPopup(
    "#e11d48",
    "MDRRMO Command Post",
    "Javier Municipal Hall / MDRRMO (New Municipal Building)",
    "Poblacion Zone 1",
    "10.79443 N, 124.93571 E (10° 47′ 40″ N, 124° 56′ 09″ E)",
    "New Municipal Building housing the MDRRMO Operations Center and emergency command post.",
    ""
  )
);

const oldMuniMarker = L.marker(L.latLng(OLD_MUNI_LAT, OLD_MUNI_LNG), {
  icon: makeJavierIcon("jv-cmd", "#7c3aed", "\u2690", "", 26)
}).addTo(map);

oldMuniMarker.bindPopup(
  makeJavierPopup(
    "#7c3aed",
    "Adjacent Compound",
    "Javier Old Municipal Building",
    "Poblacion Zone 1",
    "10.79422 N, 124.93597 E (10° 47′ 39″ N, 124° 56′ 10″ E)",
    "Adjacent civic compound supporting municipal logistics and disaster response staging.",
    ""
  )
);

// ============================================================================
// 6. CONDITIONAL STYLING & DYNAMIC GEOJSON LOADING (fetch + L.geoJSON)
// ============================================================================
let loadedGeoJSON = null;

function getRiskColor(risk) {
  switch (risk) {
    case "High":
      return "#dc2626";
    case "Moderate":
      return "#d97706";
    case "Low":
      return "#2563eb";
    case "Safe":
      return "#0d9488";
    default:
      return "#64748b";
  }
}

function renderJavierMap() {
  if (!loadedGeoJSON) return;

  markersLayer.clearLayers();
  const listEl = document.getElementById("feature-list");
  listEl.innerHTML = "";

  const checked = document.querySelectorAll(".layer-filter:checked");
  const activeCats = Array.prototype.map.call(checked, function (el) {
    return el.value;
  });
  const riskVal = document.getElementById("risk-filter").value;

  const filteredFeatures = (loadedGeoJSON.features || []).filter(function (feature) {
    const props = feature.properties || {};
    const catOk = activeCats.indexOf(props.feature_type) !== -1;
    const riskOk = riskVal === "ALL" || props.risk_level === riskVal;
    return catOk && riskOk;
  });

  document.getElementById("feature-count").textContent = filteredFeatures.length;

  const filteredCollection = {
    type: "FeatureCollection",
    features: filteredFeatures
  };

  L.geoJSON(filteredCollection, {
    pointToLayer: function (feature, latlng) {
      const props = feature.properties || {};
      const color = getRiskColor(props.risk_level);
      let shape = "jv-square";
      let sym = "\u2302";
      const extra = props.preferred ? "jv-pref" : "";

      if (props.feature_type === "Flood") {
        shape = "jv-hex";
        sym = "\u2B22";
      } else if (props.feature_type === "Landslide") {
        shape = "jv-shield";
        sym = "\u26A0";
      } else if (props.preferred) {
        sym = "\u2605";
      }

      return L.marker(latlng, {
        icon: makeJavierIcon(shape, color, sym, extra, 26)
      });
    },
    onEachFeature: function (feature, layer) {
      const props = feature.properties || {};
      const coords = (feature.geometry && feature.geometry.coordinates) || [0, 0];

      const name = props.name ?? "Unnamed Feature";
      const featureType = props.feature_type ?? "Unknown";
      const riskLevel = props.risk_level ?? "Unclassified";
      const barangay = props.barangay ?? "Javier";
      const lat = typeof props.latitude === "number" ? props.latitude : coords[1];
      const lng = typeof props.longitude === "number" ? props.longitude : coords[0];
      const notes = props.capacity_or_notes ?? "No remarks provided";
      const nearest = props.nearest_evacuation ?? "";
      const color = getRiskColor(riskLevel);

      const coordStr = Number(lat).toFixed(4) + " N, " + Number(lng).toFixed(4) + " E";

      layer.bindPopup(
        makeJavierPopup(
          color,
          featureType + " - " + riskLevel,
          name,
          barangay,
          coordStr,
          notes,
          nearest
        )
      );

      const li = document.createElement("li");
      li.style.borderLeftColor = color;
      li.textContent = name + " (" + featureType + " - " + riskLevel + ")";
      li.addEventListener("click", function () {
        map.flyTo(L.latLng(lat, lng), 15);
        layer.openPopup();
      });
      listEl.appendChild(li);
    }
  }).addTo(markersLayer);
}

fetch("./data/javier_hazards.geojson")
  .then(function (response) {
    if (!response.ok) {
      throw new Error("HTTP error " + response.status + " loading GeoJSON");
    }
    return response.json();
  })
  .then(function (data) {
    loadedGeoJSON = data;
    renderJavierMap();
  })
  .catch(function (err) {
    console.error("Failed to load GeoJSON:", err);
  });

document.querySelectorAll(".layer-filter").forEach(function (cb) {
  cb.addEventListener("change", renderJavierMap);
});

document.getElementById("risk-filter").addEventListener("change", renderJavierMap);

document.getElementById("btn-reset-view").addEventListener("click", function () {
  map.flyTo(javierCenter, INITIAL_ZOOM);
});
