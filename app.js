const STATUS_KEY = "voter_portal_status_v1";
let statusMap = JSON.parse(localStorage.getItem(STATUS_KEY) || "{}");
let currentVoters = [];
const wardCache = {};

const wardSelect = document.getElementById("wardSelect");
const genderFilter = document.getElementById("genderFilter");
const searchInput = document.getElementById("searchInput");
const voterListEl = document.getElementById("voterList");
const statusBarEl = document.getElementById("statusBar");
const summaryTextEl = document.getElementById("summaryText");

async function init() {
  try {
    const res = await fetch("web_data/wards_index.json");
    if (!res.ok) throw new Error("wards_index.json পাওয়া যায়নি");
    const indexData = await res.json();

    summaryTextEl.textContent = `মোট ভোটার: ${indexData.totalVoters || 0} | ওয়ার্ড: ${indexData.wards.length}টি`;

    wardSelect.innerHTML = indexData.wards
      .map(w => `<option value="${w.ward}">ওয়ার্ড ${w.ward} (${w.total} জন)</option>`)
      .join("");

    if (indexData.wards.length > 0) {
      await loadWard(indexData.wards[0].ward);
    } else {
      statusBarEl.textContent = "কোনো ওয়ার্ড ডেটা পাওয়া যায়নি।";
    }
  } catch (err) {
    summaryTextEl.textContent = "ডেটা লোড করা যায়নি";
    statusBarEl.textContent = `সমস্যা: ${err.message} (GitHub Pages বা লোকাল সার্ভারে web_data/ ফোল্ডার আছে কি না দেখুন)`;
  }
}

async function loadWard(wardNo) {
  statusBarEl.textContent = `ওয়ার্ড ${wardNo} লোড হচ্ছে...`;
  if (!wardCache[wardNo]) {
    const res = await fetch(`web_data/ward_${wardNo}.json`);
    if (!res.ok) throw new Error(`ward_${wardNo}.json লোড হয়নি`);
    wardCache[wardNo] = await res.json();
  }
  currentVoters = wardCache[wardNo];
  render();
}

function setStatus(voterId, state) {
  statusMap[voterId] = statusMap[voterId] === state ? "" : state;
  localStorage.setItem(STATUS_KEY, JSON.stringify(statusMap));
  render();
}

function render() {
  const gVal = genderFilter.value;
  const q = searchInput.value.trim().toLowerCase();

  const filtered = currentVoters.filter(v => {
    if (gVal !== "all" && v.g !== gVal) return false;
    if (!q) return true;
    return (
      (v.n || "").toLowerCase().includes(q) ||
      (v.v || "").toLowerCase().includes(q) ||
      (v.f || "").toLowerCase().includes(q) ||
      (v.sl || "").toLowerCase().includes(q)
    );
  });

  const shown = filtered.slice(0, 120);
  statusBarEl.textContent = `মিলছে: ${filtered.length} জন (দেখানো হচ্ছে: ${shown.length} জন)`;

  voterListEl.innerHTML = shown.map(v => {
    const st = statusMap[v.id] || "";
    const badgeCls = v.g === "মহিলা" ? "badge female" : "badge male";
    return `
      <div class="voter-card">
        <div class="voter-top">
          <span>#${v.sl} ${v.n}</span>
          <span class="${badgeCls}">${v.g}</span>
        </div>
        <div class="meta">
          ভোটার নং: <strong>${v.v}</strong><br/>
          পিতা: ${v.f || "-"} | মাতা: ${v.m || "-"}<br/>
          জন্ম: ${v.d || "-"} | ঠিকানা: ${v.a || "-"}
        </div>
        <div class="actions">
          <button class="${st === "checked" ? "active" : ""}" onclick="setStatus('${v.id}', 'checked')">চিহ্নিত</button>
          <button class="${st === "voted" ? "active" : ""}" onclick="setStatus('${v.id}', 'voted')">ভোট সম্পন্ন</button>
        </div>
      </div>
    `;
  }).join("");
}

wardSelect.addEventListener("change", e => loadWard(e.target.value));
genderFilter.addEventListener("change", render);
searchInput.addEventListener("input", render);

init();