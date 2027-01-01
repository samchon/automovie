import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieArchetypeAnimalTack,
  AutoMovieArchetypeCueTable,
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeHandcuffs,
  AutoMovieArchetypeLoadCarrier,
  AutoMovieArchetypeShirtDraft,
  AutoMovieArchetypeShirtTrim,
  AutoMovieArchetypeContactSurface,
  AutoMovieArchetypeGarmentBand,
  AutoMovieArchetypeGarmentChart,
  AutoMovieArchetypeGarmentDart,
  AutoMovieArchetypeGarmentFastening,
  AutoMovieArchetypeGarmentStrap,
  AutoMovieArchetypeJumpCrossbar,
  AutoMovieArchetypePanelLeaf,
  AutoMovieArchetypePotLid,
  AutoMovieArchetypeRunningWheel,
  AutoMovieArchetypeSeamJoin,
  AutoMovieArchetypeSkirtBlock,
  AutoMovieArchetypeTabletopCard,
  AutoMovieArchetypeTrousersBlock,
  AutoMovieArchetypeUnderwearBlock,
  AutoMovieArchetypeWheelAssembly,
} from "../../../../index";

test("common builder grip leaves one free turn along its span", () => {
  const site = AutoMovieArchetypeContactSurface.of({
    frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
    shape: { type: "grip", length: 0.2, radius: 0.01 },
  });
  assert.equal(site.width, 0.2);
  assert.deepEqual(site.surface, { type: "span", length: 0.2, radius: 0.01 });
  assert.deepEqual(site.holds, { turnX: { type: "open" } });
});

const tab = { id: "tab", width: 0.1, length: 0.3, allowance: 0 };

test("common builder band curves only the requested edge and chart exposes its full run", () => {
  const band = AutoMovieArchetypeGarmentBand.strip(tab, ["top"]);
  const piece = band.pieces[0]!;
  assert.deepEqual(piece.runs.map(({ id }) => id), ["bottom", "right", "top", "left"]);
  assert.deepEqual(piece.runs.map(({ through }) => through?.length ?? 0), [0, 0, 1, 0]);
  const chart = AutoMovieArchetypeGarmentChart.panel(piece);
  assert.deepEqual(chart.ports.top, {
    spans: [{ panel: "tab", edge: "top", from: 0, to: 1 }],
    runs: [{ piece: "tab", run: "top" }],
  });
  const wedge = { run: "top", at: 0.05, depth: 0.06, intake: 0.02 };
  const dart = AutoMovieArchetypeGarmentDart.dart({ piece, ...wedge });
  assert.deepEqual(dart.pieces[0]!.darts, [wedge]);
  assert.equal(piece.darts, undefined);
});

test("common builder strap leaves its ends loose and seam reverses only the second side", () => {
  const strap = AutoMovieArchetypeGarmentStrap.strap(tab);
  assert.deepEqual(strap.overlays, []);
  assert.deepEqual(strap.pieces[0]!.runs.map(({ opening }) => opening),
    [undefined, "tab.right", undefined, "tab.left"]);
  const a = strap.ports.right!;
  const b = strap.ports.left!;
  const join = AutoMovieArchetypeSeamJoin.join({ id: "side", a, b });
  assert.deepEqual(join.seams, [{
    id: "side",
    a: [{ panel: "tab", edge: "right", from: 0, to: 1 }],
    b: [{ panel: "tab", edge: "left", from: 1, to: 0 }],
  }]);
  assert.deepEqual(b.spans, [{ panel: "tab", edge: "left", from: 0, to: 1 }]);
});

test("common builder fastening binds hardware and preserves pair order and minimum", () => {
  const clip = AutoMovieArchetypeGarmentFastening.hardware({
    site: { type: "ledge", id: "clip", at: { type: "run", piece: "tab", run: "left", from: 0.2, to: 0.25 } },
    body: { shape: { type: "sphere", radius: 0.02 }, mass: 0.1 },
  });
  assert.equal(clip.sites![0]!.id, "clip");
  assert.equal(clip.solids![0]!.site, "clip");
  assert.equal(clip.solids![0]!.mass, 0.1);
  const pairs = [0.1, 0.2].map((y) => ({
    left: { panel: "tab", point: { x: 0, y } },
    right: { panel: "tab", point: { x: 0.1, y } },
  }));
  const cord = AutoMovieArchetypeGarmentFastening.lacing({ id: "cord", pairs });
  assert.deepEqual(cord.closures, [{ id: "cord.0", ...pairs[0] }, { id: "cord.1", ...pairs[1] }]);
  const empty = AutoMovieArchetypeGarmentFastening.lacing({ id: "cord", pairs: [] });
  assert.equal(empty.limits![0]!.minimum, 1);
  assert.equal(empty.limits![0]!.value, 0);
});

test("common builder briefs expose each waist quarter on the correct side", () => {
  const briefs = AutoMovieArchetypeUnderwearBlock.block("briefs", {
    measures: {
      waist: 0.76, hips: 0.96, seat: 1, upperLeg: 0.55, chest: 1, neck: 0.38,
      shoulderToShoulder: 0.42, shoulderSlopeFront: 20, shoulderSlopeBack: 20,
      hpsToBust: 0.28, hpsToWaistFront: 0.405, hpsToWaistBack: 0.42,
      waistToArmpit: 0.2, waistToHips: 0.2, waistToSeat: 0.25, waistToUpperLeg: 0.3,
      crossSeam: 0.7, crossSeamFront: 0.35, waistToUnderbust: "block",
    },
    segments: 8, allowance: 0.006,
  });
  for (const [quarter, panel] of Object.entries({
    frontLeft: "left.front", frontRight: "right.front", backLeft: "left.back", backRight: "right.back",
  })) {
    assert.deepEqual(briefs.ports["waist." + quarter]!.spans, [{ panel, edge: "waist", from: 0, to: 1 }]);
  }
});

test("common builder trousers keep the two sides of each back dart in waist order", () => {
  const even = (value: number) => ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
  const leg = { thigh: 0.5, ease: 0.04, knee: 0.34, kneeGirth: 0.38, hem: 0.4, passage: 0.33, inseam: 0.72 };
  const trousers = AutoMovieArchetypeTrousersBlock.block({
    density: 0.2, pockets: { front: true, back: true },
    waist: even(0.19), waistEase: even(0), seat: even(0.23), seatEase: even(0.01),
    crotch: { front: 0.335, back: 0.355 }, crotchEase: { front: 0, back: 0.01 },
    centre: { front: 0.01, back: 0.03 }, rise: 0.32, depth: 0.17, band: 0.035,
    left: leg, right: leg, segments: 12, levels: [],
    darts: [
      { quarter: "backLeft", intake: 0.02, depth: 0.1, centre: 0.08 },
      { quarter: "backRight", intake: 0.02, depth: 0.1, centre: 0.08 },
    ],
    allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
  });
  for (const [quarter, panel] of Object.entries({
    frontLeft: "leftFront", frontRight: "rightFront", backLeft: "leftBack", backRight: "rightBack",
  })) {
    const spans = trousers.ports["waist." + quarter]!.spans;
    assert.deepEqual(spans.map((span) => span.panel), quarter.startsWith("back") ? [panel, panel] : [panel]);
  }
  const edges = (side: string) => trousers.ports["waist.back" + side]!.spans.map(({ edge }) => edge);
  assert.deepEqual(edges("Left"), edges("Right").reverse());
});

test("common builder skirt divides the waist between front and back charts", () => {
  const q = { waist: 0.19, hip: 0.24, centre: 0.07, depth: 0.09 };
  const skirt = AutoMovieArchetypeSkirtBlock.block({
    frontLeft: q, frontRight: q, backLeft: q, backRight: q, length: 0.5,
    hipDrop: 0.17, inclination: 6, flare: 1.1, lowAngle: 0, density: 0.2,
    allowances: { seam: 0, hem: 0, waist: 0 },
  });
  for (const panel of ["front", "back"])
    for (const side of ["Left", "Right"])
      assert.equal(skirt.ports["waist." + panel + side]!.spans[0]!.panel, panel);
});

test("common builder panel supplies distinct push faces and two-way mount ports", () => {
  const leaf = AutoMovieArchetypePanelLeaf.part({ width: 1, height: 2, thickness: 0.04 });
  assert.equal(leaf.ports.hinge!.accepts, "both");
  assert.equal(leaf.ports.guide!.accepts, "both");
  assert.deepEqual(Object.keys(leaf.sites!).sort(), ["push", "pushBack"]);
  assert.notDeepEqual(leaf.sites!.push!.frame, leaf.sites!.pushBack!.frame);
});

test("common builder pole vault crossbar carries the event mass and both end pieces", () => {
  const bar = AutoMovieArchetypeJumpCrossbar.part({ kind: "poleVault" });
  assert.equal(bar.totalKg, 1.8);
  assert.deepEqual(bar.ports!.bar, { use: "frame", name: "bar" });
  assert.deepEqual(bar.sites!.bar, { use: "frame", name: "bar" });
  assert.deepEqual(Object.keys(bar.joins).sort(), ["leftEnd", "rightEnd", "rod"]);
});

test("common builder wheel mounts the supplied tyre and hub with optional road contact", () => {
  const wheel = AutoMovieArchetypeRunningWheel.tyre({ radius: 0.34, width: 0.18 });
  assert.deepEqual(wheel.element.shape, {
    type: "tube",
    stations: [{ y: 0, outer: 0.34, inner: 0.02 }, { y: 0.18, outer: 0.34, inner: 0.02 }],
  });
  const hub = AutoMovieArchetypeRunningWheel.hub();
  assert.deepEqual(hub.ports!.fastenerMount, { use: "pilot", name: "tip" });
  assert.deepEqual(hub.ports!.base, { use: "carrier", name: "foot" });
  const axle = AutoMovieArchetypeWheelAssembly.compose({ wheel, hub });
  assert.equal(axle.uses.wheel!.part, wheel);
  assert.equal(axle.uses.hub!.part, hub);
  const road = axle.bands?.road;
  assert.ok(road && "radius" in road && "axis" in road);
  assert.deepEqual(road.radius, { use: "wheel", name: "mark" });
  assert.deepEqual(road.axis, { use: "hub", name: "spin" });
  assert.equal(AutoMovieArchetypeWheelAssembly.compose({ wheel, hub, band: null }).bands, undefined);
});

test("common builder helm ring counts opposite spoke pairs without a road band", () => {
  const ring = AutoMovieArchetypeRunningWheel.spokedRing({ spokes: 8 });
  assert.deepEqual(ring.ports!.mark, { use: "rim", name: "mark" });
  assert.deepEqual(ring.sites!.grip, { use: "rim", name: "grip" });
  const spokes = ring.uses.spokeRing!.part;
  assert.ok("type" in spokes && spokes.type === "assembly");
  assert.equal(spokes.groups![0]!.count.value, 8);
  assert.equal(spokes.groups![0]!.count.multipleOf, 2);
  assert.equal(ring.bands, undefined);
});

test("common builder lid separates the knob grip and plate seat", () => {
  const lid = AutoMovieArchetypePotLid.part({ diameter: 0.22, kg: 0.3 });
  assert.equal(lid.totalKg, 0.3);
  assert.deepEqual(lid.sites!.lidGrip, { use: "knob", name: "lidGrip" });
  assert.deepEqual(lid.sites!.seat, { use: "plate", name: "seat" });
});

test("common builder custom card retains both fan pivots without the specimen mass", () => {
  const card = AutoMovieArchetypeTabletopCard.part({ kind: "singleCard", cardWidth: 0.06 });
  assert.equal(card.totalKg, undefined);
  for (const name of ["pivot", "pivotTop", "top", "mouth"])
    assert.deepEqual(card.sites![name], { use: "card", name });
});

test("root imports expose the composed vessel and cuff references and cue ball band", () => {
  assert.equal(AutoMovieArchetypeDrinkware.REFERENCE.mug.mass, 0.31);
  assert.equal(AutoMovieArchetypeDrinkware.REFERENCE.mug.height, 3.88 * 0.0254);
  assert.equal(AutoMovieArchetypeHandcuffs.REFERENCE["700C"].chain, 0.048);
  assert.equal(AutoMovieArchetypeHandcuffs.REFERENCE["700C-6X"].opening, 180);
  assert.equal(AutoMovieArchetypeCueTable.BANDS.ballDiameter!.minimum, 2.25 * 0.0254);
});

test("common builder yoke and lead keep the hitch and swivel distinct", () => {
  const yoke = AutoMovieArchetypeAnimalTack.equipment({ yoke: { width: 0.9, radius: 0.04 } });
  assert.deepEqual(yoke.sites!.hitch, { use: "yoke", name: "hitch" });
  assert.equal(Object.hasOwn(yoke.uses, "pack"), false);
  const lead = AutoMovieArchetypeAnimalTack.lead({ side: "right", massKg: 0.3 });
  assert.equal(lead.totalKg, 0.3);
  assert.deepEqual(lead.controls!.leadSwivel, { joint: "leadSwivel" });
  assert.deepEqual(lead.ports!.leadEnd, { use: "lead", name: "end" });
});

test("common builder halter and hobble retain their moving and paired contacts", () => {
  const halter = AutoMovieArchetypeAnimalTack.halter({ massKg: 0.68 });
  assert.equal(halter.totalKg, 0.68);
  assert.deepEqual(halter.controls!.open, { joint: "open" });
  assert.deepEqual(halter.sites!.grip, { use: "crown", name: "grip" });
  const hobble = AutoMovieArchetypeAnimalTack.hobble({ strap: 0.42, massKg: 0.5 });
  assert.equal(hobble.totalKg, 0.5);
  for (const side of ["left", "right"]) {
    assert.deepEqual(hobble.ports![side + "Cannon"], { use: side + "Cuff", name: "cannon" });
    assert.deepEqual(hobble.sites![side + "Cuff"], { use: side + "Cuff", name: "cuff" });
  }
});

test("common builder load carrier keeps the pad when either box is absent", () => {
  const pack = AutoMovieArchetypeAnimalTack.packLoad({ leftKg: null, rightKg: 7 });
  assert.deepEqual(Object.keys(pack.uses).sort(), ["pad", "rightLoad"]);
  assert.deepEqual(pack.sites!.rightLoadGrip, { use: "rightLoad", name: "grip" });
  const rightLoad = pack.uses.rightLoad!;
  const carrier = AutoMovieArchetypeLoadCarrier.part({ halfSpan: 0.3, padLength: 0.55, rightLoad });
  assert.deepEqual(carrier.uses.rightLoad, rightLoad);
  assert.deepEqual(Object.keys(carrier.joins), ["rightMount"]);
  assert.deepEqual(carrier.ports!.leftMount, { use: "pad", name: "leftMount" });
});

test("common builder shirt draft keeps the collar fold and rolled cuff on their own pieces", () => {
  const quarters = (value: number) => ({ frontLeft: value, frontRight: value, backLeft: value, backRight: value });
  const body = {
    left: { shoulder: 0.21, arm: 0.3, ease: 0.04, length: 0.62, cuff: 0.24, passage: 0.22, lowered: 0, forward: 0 },
    chest: quarters(0.25), chestEase: quarters(0.02), hip: quarters(0.23), hipEase: quarters(0.02),
    levels: [], allowance: { seam: 0.01, neck: 0.01, hem: 0.02, cuff: 0.01 },
    density: 0.12, torso: 0.7, depth: 0.2, slope: { front: 13, back: 13 },
    halfNeck: 0.08, frontDrop: 0.08, backDrop: 0.02, placket: 0.02, band: 0.04,
    stations: [0.1, 0.25, 0.4, 0.55], segments: 8,
  };
  const collar = { standHeight: 0.03, leafWidth: 0.05 };
  const draft = AutoMovieArchetypeShirtDraft.draft(undefined, { ...body, collar });
  assert.equal(draft.id, "shirt");
  const names = draft.sites!.map(({ id }) => id);
  for (const name of ["leftCuffButton", "rightCuffEdge", "backCollar", "topButton"])
    assert.ok(names.includes(name), name);
  const neck = AutoMovieArchetypeShirtTrim.collar({ body, collar, lap: 0.02 });
  assert.deepEqual(neck.pieces!.map(({ id }) => id), ["stand", "leaf"]);
  assert.equal(neck.folds![0]!.degrees, 180);
  const cuffs = AutoMovieArchetypeShirtTrim.cuffs({ left: { rolled: 0.1 }, right: {} });
  assert.deepEqual(cuffs.sites.map(({ id }) => id), ["leftCuffEdge", "rightCuffEdge"]);
  assert.equal(cuffs.sites[0]!.side, "inner");
  assert.equal(cuffs.sites[1]!.side, undefined);
  assert.deepEqual(cuffs.solids, []);
});
