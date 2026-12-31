import { AutoMovieCompiler, AutoMovieCompilerModel } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieHumanInput,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieArchetypeGarmentDraft } from "./AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentMeasure } from "./AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentSite } from "./AutoMovieArchetypeGarmentSite";
import { AutoMovieArchetypeDressing } from "./AutoMovieArchetypeDressing";
import { AutoMovieArchetypePart } from "../assembly/AutoMovieArchetypePart";
import { rectanglePiece } from "../../internal/test/garment/rectanglePiece";

const FABRIC: IAutoMovieGarmentFabric = {
  id: "sheet",
  density: 0.2,
  thickness: 0.001,
  warp: 800,
  weft: 400,
  shear: 50,
  bending: 0.0001,
  damping: 0,
  friction: 0.5,
};

function postSurface(): IAutoMovieDressingSurface {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const y of [0.7, 1.2])
    for (let side = 0; side < 12; ++side) {
      const angle = (Math.PI * side) / 6;
      positions.push(0.06 * Math.cos(angle), y, -0.06 * Math.sin(angle));
    }
  positions.push(0, 0.7, 0, 0, 1.2, 0);
  for (let side = 0; side < 12; ++side) {
    const next = (side + 1) % 12;
    indices.push(
      side, next, next + 12,
      side, next + 12, side + 12,
      24, next, side,
      25, side + 12, next + 12,
    );
  }
  return {
    type: "surface",
    positions,
    indices,
    joints: {},
  };
}

function tube(): IAutoMovieGarmentDeclaration {
  const width = 0.3;
  const height = 0.2;
  const panel = (id: string): IAutoMovieGarmentDeclaration.IPiece => ({
    id,
    grain: { x: 0, y: 1 },
    placement: {
      translation: { x: 0, y: 0, z: id === "front" ? 0.2 : -0.2 },
      turn: { y: id === "front" ? 0 : 180 },
    },
    runs: [
      { id: "waist", from: { x: width / 2, y: 0 }, allowance: 0, opening: "waist" },
      { id: "left", from: { x: -width / 2, y: 0 }, allowance: 0 },
      { id: "hem", from: { x: -width / 2, y: -height }, allowance: 0, opening: "hem" },
      { id: "right", from: { x: width / 2, y: -height }, allowance: 0 },
    ],
  });
  return AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "tube",
    density: FABRIC.density,
    spacing: 0.06,
    parts: [{
      pieces: [panel("front"), panel("back")],
      seams: [["left", "right"], ["right", "left"]].map(([a, b]) => ({
        id: a!,
        a: [{ panel: "front", edge: a!, from: 0, to: 1 }],
        b: [{ panel: "back", edge: b!, from: 1, to: 0 }],
      })),
      holds: [AutoMovieArchetypeGarmentSite.hold({ opening: "waist", level: -0.25 })],
    }],
  });
}

it("drafts ordered layers on an explicit surface and preserves coverage", () => {
  const surface = AutoMovieArchetypeDressing.surface(postSurface());
  assert.equal(surface.type, "surface");
  const layer = AutoMovieArchetypeDressing.layer({
    id: "tube",
    garment: tube(),
    fabric: FABRIC,
    color: "#124155",
    at: { x: 0, y: 1.25, z: 0 },
    clearance: 0.002,
    stretch: 0.05,
  });
  assert.equal(layer.id, "tube");
  const coverage = AutoMovieArchetypeDressing.coverage({
    standoff: { minimum: 0, maximum: 0.04 },
    regions: [{
      name: "trunk",
      by: ["tube"],
      parts: [{
        bounds: [{
          type: "beyond",
          from: ["waist"],
          to: ["hem"],
          share: 0.25,
        }],
      }],
    }],
  });
  const dressing = AutoMovieArchetypeDressing.draft(undefined, {
    id: "stand",
    wearer: surface,
    layers: [layer],
    coverage,
  });
  assert.deepEqual(dressing.coverage, coverage);
  assert.equal(dressing.type, "dressing");
  assert.deepEqual(dressing.layers.map(({ id }) => id), ["tube"]);
  const compiler = new AutoMovieCompilerModel();
  try {
    const layers = compiler.product(dressing, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    assert.deepEqual(layers.value.map(({ id }) => id), ["tube"]);
    assert.deepEqual(new Set(layers.value[0]!.cut.topology!.panels), new Set(["front", "back"]));
  } finally {
    compiler.close();
  }
});

it("keeps references and per-layer overrides and flattens layer groups in order", () => {
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "shared",
    density: 0.2,
    parts: [{ pieces: [rectanglePiece("board")] }],
  });
  const reference = { type: "reference", target: "garment", id: "shared", scope: [] } as const;
  const layer = (id: string): IAutoMovieDressing.ILayer => AutoMovieArchetypeDressing.layer({
    id,
    garment: reference,
    fabric: FABRIC,
    clearance: 0.002,
    stretch: 0.05,
    at: { x: 0.2, y: 0.2, z: 0.01 },
    holds: [{ opening: "hem" }],
    passages: [],
    placements: { board: { translation: { x: 0.2, y: 0.2, z: 0 } } },
    cutFor: { type: "reference", target: "human", id: "actor" },
  });
  const first = layer("first");
  assert.deepEqual(first.garment, reference);
  assert.deepEqual(first.holds, [{ opening: "hem" }]);
  assert.deepEqual(first.passages, []);
  assert.deepEqual(first.placements, { board: { translation: { x: 0.2, y: 0.2, z: 0 } } });
  const stack = AutoMovieArchetypeDressing.draft(undefined, {
    id: "stack",
    wearer: { type: "reference", target: "human", id: "actor" },
    deviation: 0.001,
    layers: [first, [layer("middleA"), layer("middleB")], layer("outer")],
  });
  assert.equal(stack.deviation, 0.001);
  assert.deepEqual(stack.wearer, { type: "reference", target: "human", id: "actor" });
  assert.deepEqual(stack.layers.map(({ id }) => id), ["first", "middleA", "middleB", "outer"]);
  assert.ok(garment.pieces.length === 1);
});

it("reports invalid clearance and unknown placement overrides on their layers", () => {
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "patch",
    density: 0.2,
    parts: [{ pieces: [rectanglePiece("board")] }],
  });
  const surface = AutoMovieArchetypeDressing.surface({
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    indices: [0, 1, 2, 0, 2, 3],
    joints: {},
  });
  const base = AutoMovieArchetypeDressing.layer({
    id: "base",
    garment,
    fabric: FABRIC,
    color: "#aabbcc",
    clearance: 0.002,
    stretch: 0.05,
    at: { x: 0.3, y: 0.3, z: 0.01 },
  });
  const compiler = new AutoMovieCompilerModel();
  try {
    const valid = compiler.product(AutoMovieArchetypeDressing.draft(undefined, {
      id: "valid",
      wearer: surface,
      layers: [base],
    }), { type: "layers" });
    assert.ok(valid.success, valid.success ? "" : JSON.stringify(valid.errors));
    const tight = compiler.product(AutoMovieArchetypeDressing.draft(undefined, {
      id: "tight",
      wearer: surface,
      layers: [AutoMovieArchetypeDressing.layer({ ...base, clearance: 0 })],
    }), { type: "layers" });
    assert.ok(!tight.success);
    assert.ok(tight.errors.some(({ path }) => path.includes("clearance")), JSON.stringify(tight.errors));
    const outer = AutoMovieArchetypeDressing.layer({
      ...base,
      id: "outer",
      at: { x: 0.3, y: 0.3, z: 0.02 },
      placements: { typo: { translation: { x: 0, y: 0, z: 0 } } },
    });
    const shared = compiler.product(AutoMovieArchetypeDressing.draft(undefined, {
      id: "reference",
      wearer: surface,
      layers: [base, outer],
    }), { type: "layers" });
    assert.ok(!shared.success);
    assert.ok(shared.errors.some(({ kind, segments }) =>
      kind === "reference" && segments.join(".") === "layers.1.placements.typo"), JSON.stringify(shared.errors));
    assert.deepEqual(shared.value!.map(({ id }) => id), ["base", "outer"]);
  } finally {
    compiler.close();
  }
});

it("reports missing garment landmarks under the garment of their dressing layer", () => {
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "missing",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("board")],
      figures: [AutoMovieArchetypeGarmentMeasure.figure("level", AutoMovieArchetypeGarmentMeasure.wearerJoint("ghost", "y"))],
    }],
  });
  const surface = AutoMovieArchetypeDressing.surface({
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    indices: [0, 1, 2, 0, 2, 3],
    joints: {},
  });
  const dressing = AutoMovieArchetypeDressing.draft(undefined, {
    id: "layered",
    wearer: surface,
    layers: [AutoMovieArchetypeDressing.layer({
      id: "base",
      garment,
      fabric: FABRIC,
      clearance: 0.002,
      stretch: 0.05,
      at: { x: 0.3, y: 0.3, z: 0.01 },
    })],
  });
  const compiler = new AutoMovieCompilerModel();
  try {
    const layers = compiler.product(dressing, { type: "layers" });
    assert.ok(!layers.success);
    assert.deepEqual(
      layers.errors.map(({ kind, segments }) => [kind, segments]),
      [["reference", ["layers", 0, "garment", "figures", 0, "value", "joint"]]],
    );
  } finally {
    compiler.close();
  }
});

it("compiles a dressing on an inline human wearer", () => {
  const eye = { palpebralFissureLength: 29, palpebralFissureHeight: 12 };
  const ear = { length: 65, breadth: 29, protrusion: 24 };
  const hand = { handLength: 194, palmLength: 117, handBreadth: 90, thumbLength: 70 };
  const foot = { footLength: 270, footBreadth: 100, ankleHeight: 67 };
  const human: IAutoMovieHumanInput = {
    type: "human",
    id: "actor",
    massKg: 75,
    parameters: {
      body: {
        anatomy: {
          sex: "male",
          bodyFatPercentage: 20,
          inseam: 770,
          stature: 1755,
          biacromialBreadth: 397,
          chestCircumference: 990,
          bustPointWidth: 216,
          underbustCircumference: 925,
          backNeckToWaist: 412,
          sideNeckToBustPoint: 272,
          waistCircumference: 840,
          hipCircumference: 983,
          neckBaseCircumference: 408,
          neckCircumference: 380,
          upperArmLength: 340,
          forearmLength: 270,
          elbowCircumference: 277,
          wristCircumference: 174,
          thighCircumference: 596,
          kneeCircumference: 386,
          calfCircumference: 378,
          handCircumference: 214,
          upperArmCircumference: 317,
          forearmCircumference: 287,
        },
      },
      head: {
        length: 197,
        cephalicIndex: 77,
        circumference: 568,
        height: 239,
        faceHeight: 127,
        faceWidth: 140,
        mandibularWidth: 104,
        minimumFrontalWidth: 111,
        mouthOpening: 55,
        mandibularLaterotrusion: 10,
        face: {
          eyePair: { left: eye, right: eye },
          intercanthalWidth: 33,
          nose: { width: 36, height: 57, protrusion: 21 },
          mouth: { width: 51, upperVermilionHeight: 7.5, lowerVermilionHeight: 8.7 },
        },
        earPair: { left: ear, right: ear },
      },
      extremities: { hands: { left: hand, right: hand }, feet: { left: foot, right: foot } },
    },
  };
  const dressing = AutoMovieArchetypeDressing.draft(undefined, {
    id: "onHuman",
    wearer: { type: "reference", target: "human", id: human.id },
    layers: [],
  });
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.replace([human]).success);
    const wearer = compiler.model.product(dressing, { type: "wearer" });
    assert.ok(wearer.success, wearer.success ? "" : JSON.stringify(wearer.errors));
    assert.ok(wearer.value.positions.length > 0);
    assert.ok(wearer.value.indices.length > 0);
    const layers = compiler.model.product(dressing, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    assert.deepEqual(layers.value, []);
  } finally {
    compiler.close();
  }
});

it("compiles a dressing on an inline and referenced part-model wearer", () => {
  const box = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.3, depth: 0.2 },
      material: "wood",
      weight: { type: "measured", kg: 1 },
    },
    ports: {},
  });
  const assembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(box) },
    joins: {},
    wearerRings: {
      trunk: {
        points: [
          { x: -0.1, y: 0, z: -0.1 },
          { x: 0.1, y: 0, z: -0.1 },
          { x: 0.1, y: 0, z: 0.1 },
          { x: -0.1, y: 0, z: 0.1 },
        ],
        line: [{ x: 0, y: -0.15, z: 0 }, { x: 0, y: 0.15, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      },
    },
  });
  const model = AutoMovieArchetypePart.model("mannequin", AutoMovieArchetypePart.use(assembly));
  const reference = {
    type: "reference" as const,
    target: "part-model" as const,
    id: model.id,
  };
  const inline = AutoMovieArchetypeDressing.draft(undefined, {
    id: "inline",
    wearer: model,
    layers: [],
  });
  const shared = AutoMovieArchetypeDressing.draft(undefined, {
    id: "shared",
    wearer: reference,
    layers: [],
  });
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.parts.replace([model]).success);
    const inlineWearer = compiler.model.product(inline, { type: "wearer" });
    assert.ok(inlineWearer.success, inlineWearer.success ? "" : JSON.stringify(inlineWearer.errors));
    assert.ok(inlineWearer.value.positions.length > 0);
    const sharedWearer = compiler.model.product(shared, { type: "wearer" });
    assert.ok(sharedWearer.success, sharedWearer.success ? "" : JSON.stringify(sharedWearer.errors));
    assert.deepEqual(
      Array.from(inlineWearer.value.positions),
      Array.from(sharedWearer.value.positions),
    );
    const layers = compiler.model.product(shared, { type: "layers" });
    assert.ok(layers.success, layers.success ? "" : JSON.stringify(layers.errors));
    assert.deepEqual(layers.value, []);
  } finally {
    compiler.close();
  }
});
