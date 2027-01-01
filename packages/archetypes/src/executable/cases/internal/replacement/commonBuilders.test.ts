import assert from "node:assert/strict";
import { test } from "vitest";

import {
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
    hipDrop: 0.17, inclination: 6, flare: 1.1, lowAngle: 0,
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
  assert.deepEqual(axle.bands!.road!.radius, { use: "wheel", name: "mark" });
  assert.deepEqual(axle.bands!.road!.axis, { use: "hub", name: "spin" });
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
