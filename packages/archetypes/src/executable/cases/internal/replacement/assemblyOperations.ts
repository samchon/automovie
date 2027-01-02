import type { IAutoMovieSuppliedModel } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMatter } from "../../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import assert from "node:assert/strict";

const source = { type: "estimate", reason: "fixture dimensions" } as const;
const rows = { a: { width: 1 }, b: { width: 2 } };
const choice = { value: "wide", options: { wide: { fixed: { width: 2 } } } } as const;
const apart = { type: "apart", things: ["lid"], from: ["body"], distance: 0.001, poses: [[{ joint: "lid", at: [0] }]] } as const;
const frame = { type: "frame", ports: {} } as const;
const root = { part: frame };
const from = { use: "rail", name: "pivot" };
const to = { use: "arm", name: "base" };
const policy = { continuity: "G1", distance: 0, angle: 1 } as const;
const copy = { key: "left", frame: { type: "turns", xyz: [1, 0, 0], turns: [] } } as const;
const element = {
  shape: { type: "box", width: 1, height: 2, depth: 3 },
  material: "wood", weight: { type: "measured", kg: 1 },
} as const;
const supplied = {
  type: "supplied-model", id: "fixture-source",
  source: { type: "rig", entity: {
    root: { id: "root", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    joints: [], bodies: [], sites: [],
  } },
} satisfies IAutoMovieSuppliedModel;
const friction = { against: "oak", static: 0.5, kinetic: 0.3, source: "fixture" };

export const ASSEMBLY_OPERATIONS = [
  ["AC12:Measure.difference", "Measure", "difference", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMeasure.difference(6, 2), { operator: "-", left: 6, right: 2 });
  }],
  ["AC12:Measure.greatest", "Measure", "greatest", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMeasure.greatest([6, 2]), { operator: "max", left: 6, right: 2 });
  }],
  ["AC12:Measure.least", "Measure", "least", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMeasure.least([6, 2]), { operator: "min", left: 6, right: 2 });
  }],
  ["AC12:Measure.sum", "Measure", "sum", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMeasure.sum([6, 2]), { operator: "+", left: 6, right: 2 });
  }],
  ["AC12:Measure.product", "Measure", "product", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMeasure.product([6, 2]), { operator: "*", left: 6, right: 2 });
  }],
  ["AC12:Measure.ratio", "Measure", "ratio", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMeasure.ratio(6, 2), { operator: "/", left: 6, right: 2 });
  }],
  ["AC12:Band.across", "Draw", "across", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.across(rows, "width", source), { rows, dimension: "width", unit: "m", source });
  }],
  ["AC12:Band.metres", "Draw", "band", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.band("m", 1, 2, source), { minimum: 1, maximum: 2, unit: "m", source });
  }],
  ["AC12:Band.of", "Draw", "value", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.value("m", 2, source), { value: 2, unit: "m", source });
  }],
  ["AC12:Band.value", "Draw", "choice", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.choice(choice), choice);
  }],
  ["AC31:Cart.harnessLines", "Draw", "relation", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.relation(apart), apart);
  }],
  ["AC12:Limit.angle", "Draw", "limitAngle", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.limitAngle(-10, 20, "travel"), { required: true, minimum: -10, maximum: 20, unit: "degrees", source: "travel" });
  }],
  ["AC12:Limit.count", "Draw", "limitCount", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.limitCount(2, "copies", 5), { required: true, minimum: 2, maximum: 5, unit: "", whole: true, source: "copies" });
  }],
  ["AC12:Limit.positive", "Draw", "limitPositive", "default", () => {
    assert.deepEqual(AutoMovieArchetypeDraw.limitPositive("m", "length"), { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "length" });
  }],
  ["AC12:Part.frame", "Part", "frame", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.frame({}), { type: "frame", ports: {} });
  }],
  ["AC13:Part.use", "Part", "use", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.use(frame, { seed: 7 }), { part: frame, seed: 7 });
  }],
  ["AC13:Part.ref", "Part", "ref", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.ref("arm", "base", "left"), { use: "arm", name: "base", key: "left" });
  }],
  ["AC13:Part.model", "Part", "model", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.model("arm", root), { type: "part-model", id: "arm", root });
  }],
  ["AC12:Part.leaf", "Part", "leaf", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.leaf({ element, ports: {} }), { type: "leaf", element, ports: {} });
  }],
  ["AC13:Part.assemble", "Part", "assemble", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.assemble({ base: "arm", uses: { arm: root }, joins: {}, ports: {} }), { type: "assembly", base: "arm", uses: { arm: root }, joins: {}, ports: {} });
  }],
  ["AC12:Bundle.part", "Part", "slot", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.slot({ demand: { mount: "base" } }), { demand: { mount: "base" } });
  }],
  ["AC12:Part.supplied", "Part", "supplied", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.supplied({ source: supplied, ports: {} }), { type: "import", source: supplied, ports: {} });
  }],
  ["AC13:Part.repeat", "Part", "repeat", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.repeat(root, [copy]), { ...root, copies: [copy] });
  }],
  ["AC13:Part.seam", "Part", "seam", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.seam(from, to, policy), { a: from, b: to, policy });
  }],
  ["AC13:Part.fixed", "Part", "fixed", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.fixed(from, to), { type: "fixed", from, to });
  }],
  ["AC13:Part.hinge", "Part", "hinge", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.hinge(from, to, [0, 1]), { type: "hinge", from, to, range: [0, 1] });
  }],
  ["AC13:Part.slide", "Part", "slide", "default", () => {
    assert.deepEqual(AutoMovieArchetypePart.slide(from, to, [0, 1]), { type: "slide", from, to, range: [0, 1] });
  }],
  ["AC12:Friction", "Matter", "frictionPair", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMatter.frictionPair(friction), friction);
  }],
  ["AC12:Density", "Matter", "substance", "default", () => {
    const cork = AutoMovieArchetypeMatter.substance({
      id: "cork", density: { value: 200, source: "fixture" }, friction: [friction],
      acoustic: "wood", appearance: { color: "#b08d62", roughness: 0.9, source: "fixture" },
    });
    assert.deepEqual(cork.density, { value: 200, source: "fixture" });
    assert.deepEqual(cork.friction, [friction]);
  }],
  ["AC12:Material", "Matter", "measured", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMatter.measured({ material: "oak", kg: 2 }), { material: "oak", weight: { type: "measured", kg: 2 } });
  }],
  ["AC12:Matter.shared", "Matter", "shared", "default", () => {
    assert.equal(AutoMovieArchetypeMatter.shared("oak").weight.type, "allocated");
  }],
  ["AC12:Matter.weighed", "Matter", "weighed", "default", () => {
    assert.deepEqual(AutoMovieArchetypeMatter.weighed("oak").weight, { type: "density", kgPerM3: 750 });
  }],
] as const;
