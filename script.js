const stems = [
  { c: "甲", e: "Wood", p: "+" }, { c: "乙", e: "Wood", p: "−" },
  { c: "丙", e: "Fire", p: "+" }, { c: "丁", e: "Fire", p: "−" },
  { c: "戊", e: "Earth", p: "+" }, { c: "己", e: "Earth", p: "−" },
  { c: "庚", e: "Metal", p: "+" }, { c: "辛", e: "Metal", p: "−" },
  { c: "壬", e: "Water", p: "+" }, { c: "癸", e: "Water", p: "−" }
];
const branches = [
  { c: "子", a: "Rat", e: "Water" }, { c: "丑", a: "Ox", e: "Earth" },
  { c: "寅", a: "Tiger", e: "Wood" }, { c: "卯", a: "Rabbit", e: "Wood" },
  { c: "辰", a: "Dragon", e: "Earth" }, { c: "巳", a: "Snake", e: "Fire" },
  { c: "午", a: "Horse", e: "Fire" }, { c: "未", a: "Goat", e: "Earth" },
  { c: "申", a: "Monkey", e: "Metal" }, { c: "酉", a: "Rooster", e: "Metal" },
  { c: "戌", a: "Dog", e: "Earth" }, { c: "亥", a: "Pig", e: "Water" }
];
const generating = { Wood: "Fire", Fire: "Earth", Earth: "Metal", Metal: "Water", Water: "Wood" };
const controlling = { Wood: "Earth", Earth: "Water", Water: "Fire", Fire: "Metal", Metal: "Wood" };
const pairs = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
const clashes = [[0,6],[1,7],[2,8],[3,9],[4,10],[5,11]];
const mod = (n, m) => ((n % m) + m) % m;

function chart(dateString, timeString) {
  const [y, m, d] = dateString.split("-").map(Number);
  const [hour] = (timeString || "12:00").split(":").map(Number);
  const beforeLiChun = m < 2 || (m === 2 && d < 4);
  const solarYear = beforeLiChun ? y - 1 : y;
  const yearStem = mod(solarYear - 4, 10), yearBranch = mod(solarYear - 4, 12);
  const boundaries = [4, 6, 6, 5, 6, 6, 7, 8, 8, 8, 7, 7];
  let monthIndex = mod(m - 2 - (d < boundaries[m - 1] ? 1 : 0), 12);
  const monthBranch = mod(monthIndex + 2, 12);
  const monthStem = mod((yearStem % 5) * 2 + 2 + monthIndex, 10);
  const anchor = Date.UTC(2000, 0, 7); // widely used Jia-Zi day reference
  const current = Date.UTC(y, m - 1, d);
  const dayIndex = mod(Math.round((current - anchor) / 86400000), 60);
  const dayStem = dayIndex % 10, dayBranch = dayIndex % 12;
  const hourBranch = mod(Math.floor((hour + 1) / 2), 12);
  const hourStem = mod((dayStem % 5) * 2 + hourBranch, 10);
  return {
    pillars: [[yearStem, yearBranch], [monthStem, monthBranch], [dayStem, dayBranch], [hourStem, hourBranch]],
    dayElement: stems[dayStem].e, dayPolarity: stems[dayStem].p, animal: branches[yearBranch].a,
    elements: [stems[yearStem].e, branches[yearBranch].e, stems[monthStem].e, branches[monthBranch].e, stems[dayStem].e, branches[dayBranch].e, stems[hourStem].e, branches[hourBranch].e]
  };
}

function compare(a, b) {
  let score = 64;
  if (a.dayElement === b.dayElement) score += 10;
  if (generating[a.dayElement] === b.dayElement || generating[b.dayElement] === a.dayElement) score += 17;
  if (controlling[a.dayElement] === b.dayElement || controlling[b.dayElement] === a.dayElement) score -= 5;
  if (a.dayPolarity !== b.dayPolarity) score += 5;
  const ab = [a.pillars[0][1], b.pillars[0][1]];
  if (pairs.some(p => p.every(x => ab.includes(x)))) score += 9;
  if (clashes.some(p => p.every(x => ab.includes(x)))) score -= 7;
  const shared = new Set(a.elements.filter(e => b.elements.includes(e))).size;
  score += shared * 2;
  return Math.max(42, Math.min(96, score));
}

function pillarMarkup(name, data) {
  const labels = ["YEAR", "MONTH", "DAY", "HOUR"];
  return `<article class="pillar-card"><h3>${escapeHtml(name)}'s four pillars</h3><div class="pillar-row">${data.pillars.map((p, i) => `<div class="pillar"><b>${stems[p[0]].c}${branches[p[1]].c}</b><small>${labels[i]}<br>${stems[p[0]].e}</small></div>`).join("")}</div></article>`;
}

function escapeHtml(value) { const el = document.createElement("div"); el.textContent = value; return el.innerHTML; }

document.querySelector("#compatibility-form").addEventListener("submit", e => {
  e.preventDefault();
  const form = new FormData(e.currentTarget), error = document.querySelector("#form-error");
  const n1 = form.get("name1").trim(), n2 = form.get("name2").trim();
  const d1 = form.get("date1"), d2 = form.get("date2");
  const today = new Date().toISOString().slice(0, 10);
  if (!n1 || !n2 || !d1 || !d2) { error.textContent = "Please complete both names and birth dates."; return; }
  if (d1 > today || d2 > today) { error.textContent = "Birth dates cannot be in the future."; return; }
  error.textContent = "";
  const a = chart(d1, form.get("time1")), b = chart(d2, form.get("time2"));
  const score = compare(a, b);
  const label = score >= 85 ? "A naturally magnetic bond" : score >= 70 ? "A beautifully balanced bond" : score >= 58 ? "A connection that grows with care" : "A bond of meaningful lessons";
  document.querySelector("#score").textContent = score;
  document.querySelector("#match-label").textContent = label;
  document.querySelector("#result-names").textContent = `${n1} & ${n2}`;
  document.querySelector("#summary").textContent = `${n1}'s ${a.dayElement} Day Master meets ${n2}'s ${b.dayElement} energy. This suggests ${generating[a.dayElement] === b.dayElement || generating[b.dayElement] === a.dayElement ? "a supportive flow where one person naturally encourages the other" : a.dayElement === b.dayElement ? "shared instincts and an easy sense of being understood" : "different strengths that can become complementary through patience"}.`;
  document.querySelector("#pillars").innerHTML = pillarMarkup(n1, a) + pillarMarkup(n2, b);
  document.querySelector("#insights").innerHTML = `
    <article class="insight"><b>♡ Emotional rhythm</b><p>${a.dayPolarity !== b.dayPolarity ? "Yin and Yang qualities create a natural give-and-take. Make room for both softness and initiative." : "Your similar pace builds recognition. Take turns leading so neither voice disappears."}</p></article>
    <article class="insight"><b>✦ Shared growth</b><p>Your ${a.animal} and ${b.animal} signs invite you to stay curious about each other's way of handling change.</p></article>
    <article class="insight"><b>☼ Gentle guidance</b><p>${score >= 70 ? "Protect this harmony with honest check-ins, especially before small worries grow." : "Differences are information, not destiny. Name your needs clearly and listen without fixing."}</p></article>`;
  const results = document.querySelector("#results"); results.hidden = false; results.scrollIntoView({behavior:"smooth", block:"start"});
});

document.querySelector("#restart").addEventListener("click", () => {
  document.querySelector("#results").hidden = true;
  document.querySelector("#reading").scrollIntoView({behavior:"smooth"});
});
