"use client";

import React, { useEffect, useState } from "react";

interface Line {
id: string;
name: string;
unit: string;
qty: number;
dry: number;
coeff: number;
}

interface SavedQuote {
id: string;
number: string;
client: string;
siteAddress: string;
vat: number;
deposit: number;
lines: Line[];
}

interface CompanyInfo {
name: string;
siret: string;
phone: string;
address: string;
}

const CATALOG = [
{ name: "Dalle béton armé (12-15 cm)", unit: "m²", dry: 68, coeff: 1.45 },
{ name: "Chape fluide / ragréage", unit: "m²", dry: 26, coeff: 1.45 },
{ name: "Cloison BA13 + isolation", unit: "m²", dry: 38, coeff: 1.4 },
{ name: "Carrelage sol grès cérame", unit: "m²", dry: 58, coeff: 1.42 },
{ name: "Peinture murs & plafonds (2 couches)", unit: "m²", dry: 24, coeff: 1.45 },
{ name: "Installation chantier & gravats", unit: "forfait", dry: 420, coeff: 1.35 },
{ name: "Ouverture mur porteur + IPN", unit: "forfait", dry: 1450, coeff: 1.5 },
{ name: "Maçonnerie agglos / parpaings", unit: "m²", dry: 52, coeff: 1.42 },
{ name: "Doublage thermique intérieur", unit: "m²", dry: 54, coeff: 1.42 },
{ name: "Faux plafond BA13 suspendu", unit: "m²", dry: 46, coeff: 1.4 },
{ name: "Faïence murale salle d'eau / cuisine", unit: "m²", dry: 62, coeff: 1.42 },
{ name: "Parquet stratifié / vinyle clipsable", unit: "m²", dry: 42, coeff: 1.38 },
{ name: "Pose bloc-porte intérieur", unit: "u", dry: 185, coeff: 1.4 },
{ name: "Création point d'eau (alim + évac)", unit: "u", dry: 340, coeff: 1.42 },
{ name: "Point lumineux ou prise encastrée", unit: "u", dry: 115, coeff: 1.45 },
];

const DEFAULT_COMPANY: CompanyInfo = {
name: "",
siret: "",
phone: "",
address: "",
};

function calcTotals(lines: Line[], vat: number, deposit: number) {
const dryTotal = lines.reduce((s, l) => s + l.qty * l.dry, 0);
const htTotal = lines.reduce((s, l) => s + l.qty * l.dry * l.coeff, 0);
const margin = htTotal - dryTotal;
const ttcTotal = htTotal * (1 + vat / 100);
const depositAmt = ttcTotal * (deposit / 100);
return { dryTotal, htTotal, margin, ttcTotal, depositAmt };
}

export default function Page() {
const [company, setCompany] = useState<CompanyInfo>(DEFAULT_COMPANY);
const [showCompany, setShowCompany] = useState(false);
const [editingId, setEditingId] = useState<string | null>(null);
const [quoteNumber, setQuoteNumber] = useState("DEV-001");
const [client, setClient] = useState("");
const [siteAddress, setSiteAddress] = useState("");
const [vat, setVat] = useState(10);
const [deposit, setDeposit] = useState(30);
const [selectedIdx, setSelectedIdx] = useState(0);
const [qty, setQty] = useState(1);
const [lines, setLines] = useState<Line[]>([]);
const [quotes, setQuotes] = useState<SavedQuote[]>([]);

useEffect(() => {
try {
const savedCompany = localStorage.getItem("batimarge_company_v1");
if (savedCompany) setCompany(JSON.parse(savedCompany));
const savedLines = localStorage.getItem("batimarge_lines_v1");
if (savedLines) setLines(JSON.parse(savedLines));
const savedQuotes = localStorage.getItem("batimarge_quotes_v1");
if (savedQuotes) {
const parsed: SavedQuote[] = JSON.parse(savedQuotes);
setQuotes(parsed);
setQuoteNumber(`DEV-${String(parsed.length + 1).padStart(3, "0")}`);
}
} catch {}
}, []);

useEffect(() => {
try {
localStorage.setItem("batimarge_company_v1", JSON.stringify(company));
} catch {}
}, [company]);

useEffect(() => {
try {
localStorage.setItem("batimarge_lines_v1", JSON.stringify(lines));
} catch {}
}, [lines]);

useEffect(() => {
try {
localStorage.setItem("batimarge_quotes_v1", JSON.stringify(quotes));
} catch {}
}, [quotes]);

const addLine = () => {
const item = CATALOG[selectedIdx] || CATALOG[0];
setLines((prev) => [
...prev,
{
id: String(Date.now() + Math.random()),
name: item.name,
unit: item.unit,
qty: Math.max(0.1, Number(qty) || 1),
dry: item.dry,
coeff: item.coeff,
},
]);
};

const updateLine = (id: string, patch: Partial<Line>) => {
setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
};

const newQuote = () => {
setEditingId(null);
setQuoteNumber(`DEV-${String(quotes.length + 1).padStart(3, "0")}`);
setClient("");
setSiteAddress("");
setVat(10);
setDeposit(30);
setLines([]);
};

const saveQuote = () => {
const item: SavedQuote = {
id: editingId || String(Date.now() + Math.random()),
number: quoteNumber || "DEV-001",
client: client.trim() || "Client sans nom",
siteAddress: siteAddress.trim(),
vat,
deposit,
lines,
};
if (editingId) {
setQuotes((prev) => prev.map((q) => (q.id === editingId ? item : q)));
} else {
setQuotes((prev) => [item, ...prev]);
}
newQuote();
};

const loadQuote = (q: SavedQuote) => {
setEditingId(q.id);
setQuoteNumber(q.number);
setClient(q.client);
setSiteAddress(q.siteAddress || "");
setVat(q.vat);
setDeposit(q.deposit);
setLines(q.lines);
};

const deleteQuote = (id: string) => {
setQuotes((prev) => prev.filter((q) => q.id !== id));
if (editingId === id) newQuote();
};

const { htTotal, margin, ttcTotal, depositAmt } = calcTotals(lines, vat, deposit);

const shareWA = () => {
const txt =
`BâtiMarge - ${quoteNumber} (${client || "Client"})\n` +
(siteAddress ? `Chantier : ${siteAddress}\n` : "") +
lines.map((l) => `• ${l.name} (${l.qty} ${l.unit}) : ${(l.qty * l.dry * l.coeff).toFixed(2)} € HT`).join("\n") +
`\nTotal HT : ${htTotal.toFixed(2)} €\nTotal TTC : ${ttcTotal.toFixed(2)} €\nAcompte (${deposit}%) : ${depositAmt.toFixed(2)} €`;
window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, "_blank");
};

return (
<div className="min-h-screen bg-slate-100 p-4 text-slate-900 print:bg-white print:p-0">
<div className="mx-auto max-w-2xl space-y-4">
<div className="rounded-xl bg-slate-900 p-4 text-white flex justify-between items-center gap-2 print:bg-white print:text-slate-900 print:border-b print:rounded-none">
<div>
<h1 className="text-lg font-bold">{company.name || "BâtiMarge"}</h1>
<p className="text-xs text-slate-300 print:text-slate-600">
{company.siret ? `SIRET : ${company.siret}` : "Devis chantier & marge BTP"}
{company.phone ? ` • Tél : ${company.phone}` : ""}
</p>
{company.address && (
<p className="text-xs text-slate-300 print:text-slate-600">{company.address}</p>
)}
</div>
<div className="flex gap-2 print:hidden">
<button
onClick={() => setShowCompany((v) => !v)}
className="rounded bg-slate-700 px-3 py-1.5 text-xs font-bold text-white"
>
Entreprise
</button>
<button onClick={newQuote} className="rounded bg-slate-700 px-3 py-1.5 text-xs font-bold text-white">
+ Nouveau
</button>
<button onClick={() => window.print()} className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950">
PDF / Imprimer
</button>
</div>
</div>

{showCompany && (
<div className="rounded-xl bg-white p-4 shadow space-y-2 print:hidden">
<h2 className="text-sm font-bold">Informations entreprise</h2>
<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
<input
type="text"
placeholder="Nom de l'entreprise"
value={company.name}
onChange={(e) => setCompany({ ...company, name: e.target.value })}
className="rounded border p-2 text-sm"
/>
<input
type="text"
placeholder="N° SIRET"
value={company.siret}
onChange={(e) => setCompany({ ...company, siret: e.target.value })}
className="rounded border p-2 text-sm"
/>
<input
type="text"
placeholder="Téléphone"
value={company.phone}
onChange={(e) => setCompany({ ...company, phone: e.target.value })}
className="rounded border p-2 text-sm"
/>
<input
type="text"
placeholder="Adresse entreprise"
value={company.address}
onChange={(e) => setCompany({ ...company, address: e.target.value })}
className="rounded border p-2 text-sm"
/>
</div>
</div>
)}

<div className="rounded-xl bg-white p-4 shadow space-y-3 print:shadow-none">
<div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
<input
type="text"
placeholder="N° Devis"
value={quoteNumber}
onChange={(e) => setQuoteNumber(e.target.value)}
className="rounded border p-2 text-sm"
/>
<input
type="text"
placeholder="Nom du client"
value={client}
onChange={(e) => setClient(e.target.value)}
className="sm:col-span-2 rounded border p-2 text-sm"
/>
</div>
<input
type="text"
placeholder="Adresse du chantier"
value={siteAddress}
onChange={(e) => setSiteAddress(e.target.value)}
className="w-full rounded border p-2 text-sm"
/>
<div className="flex gap-2 print:hidden">
<select
value={selectedIdx}
onChange={(e) => setSelectedIdx(Number(e.target.value))}
className="flex-1 rounded border p-2 text-sm"
>
{CATALOG.map((c, i) => (
<option key={c.name} value={i}>
{c.name} — {c.dry}€/{c.unit} (×{c.coeff})
</option>
))}
</select>
<input
type="number"
min="0.1"
step="0.5"
value={qty}
onChange={(e) => setQty(Number(e.target.value))}
className="w-20 rounded border p-2 text-sm"
/>
<button onClick={addLine} className="rounded bg-amber-500 px-3 py-2 text-sm font-bold text-slate-950">
+ Ajouter
</button>
</div>
</div>

<div className="rounded-xl bg-white p-4 shadow space-y-3 print:shadow-none">
{lines.length === 0 ? (
<p className="text-sm text-slate-500">Aucun ouvrage ajouté.</p>
) : (
lines.map((l) => (
<div key={l.id} className="border-b pb-3 text-sm space-y-2">
<div className="flex items-center justify-between">
<div className="font-semibold">{l.name}</div>
<button
onClick={() => setLines(lines.filter((x) => x.id !== l.id))}
className="text-xs text-red-600 print:hidden"
>
Suppr.
</button>
</div>
<div className="grid grid-cols-3 gap-2 text-xs">
<label>
Qté ({l.unit})
<input
type="number"
step="0.5"
value={l.qty}
onChange={(e) => updateLine(l.id, { qty: Number(e.target.value) })}
className="mt-0.5 w-full rounded border p-1"
/>
</label>
<label>
Coût sec (€)
<input
type="number"
step="1"
value={l.dry}
onChange={(e) => updateLine(l.id, { dry: Number(e.target.value) })}
className="mt-0.5 w-full rounded border p-1"
/>
</label>
<label>
Coeff.
<input
type="number"
step="0.05"
value={l.coeff}
onChange={(e) => updateLine(l.id, { coeff: Number(e.target.value) })}
className="mt-0.5 w-full rounded border p-1"
/>
</label>
</div>
<div className="text-xs font-semibold text-slate-700">
Vente HT : {(l.qty * l.dry * l.coeff).toFixed(2)} €
</div>
</div>
))
)}
</div>

<div className="rounded-xl bg-slate-900 p-4 text-white space-y-1 text-sm print:bg-white print:text-slate-900 print:border">
<div className="flex justify-between text-emerald-400 print:hidden">
<span>Marge brute</span>
<span>+{margin.toFixed(2)} €</span>
</div>
<div className="flex justify-between">
<span>Total HT</span>
<span>{htTotal.toFixed(2)} €</span>
</div>
<div className="flex justify-between items-center">
<span>TVA (%)</span>
<input
type="number"
value={vat}
onChange={(e) => setVat(Number(e.target.value))}
className="w-16 rounded bg-slate-800 px-2 py-0.5 text-right print:bg-transparent print:w-auto"
/>
</div>
<div className="flex justify-between text-base font-bold text-amber-400 pt-1 print:text-slate-900">
<span>Total TTC</span>
<span>{ttcTotal.toFixed(2)} €</span>
</div>
<div className="flex justify-between items-center text-xs text-slate-300 print:text-slate-700">
<span>Acompte ({deposit}%)</span>
<span>{depositAmt.toFixed(2)} €</span>
</div>
<div className="flex justify-between items-center text-xs print:hidden">
<span>% Acompte</span>
<input
type="number"
value={deposit}
onChange={(e) => setDeposit(Number(e.target.value))}
className="w-16 rounded bg-slate-800 px-2 py-0.5 text-right"
/>
</div>
<div className="mt-3 flex gap-2 print:hidden">
<button onClick={saveQuote} className="flex-1 rounded bg-amber-500 py-2 text-sm font-bold text-slate-950">
{editingId ? "Mettre à jour le devis" : "Enregistrer le devis"}
</button>
<button onClick={shareWA} className="rounded bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
WhatsApp
</button>
</div>
</div>

<div className="rounded-xl bg-white p-4 shadow space-y-2 print:hidden">
<h2 className="text-sm font-bold text-slate-900">Devis enregistrés ({quotes.length})</h2>
{quotes.length === 0 ? (
<p className="text-xs text-slate-500">Aucun devis enregistré pour le moment.</p>
) : (
quotes.map((q) => {
const qt = calcTotals(q.lines, q.vat, q.deposit);
return (
<div key={q.id} className="flex items-center justify-between border-b pb-2 text-sm gap-2">
<div>
<div className="font-semibold">
{q.number} — {q.client}
</div>
<div className="text-xs text-slate-500">
{qt.ttcTotal.toFixed(2)} € TTC • Marge +{qt.margin.toFixed(2)} €
</div>
</div>
<div className="flex gap-2">
<button onClick={() => loadQuote(q)} className="rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold">
Ouvrir
</button>
<button onClick={() => deleteQuote(q.id)} className="rounded px-2 py-1 text-xs text-red-600">
Suppr.
</button>
</div>
</div>
);
})
)}
</div>
</div>
</div>
);
}
