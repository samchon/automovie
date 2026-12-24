import assert from "node:assert/strict";

import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel as Model,
  IAutoMovieModelProducts as Products,
  IAutoMovieMotionGarmentFit,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRig } from "../performance/retainedRigs";
import { prepareGarmentDomain } from "./prepareGarmentDomain";

const zero = { x: 0, y: 0, z: 0 };
const rotation = { ...zero, z: 1, w: 0 };
const location = { file: "cloth.ts", line: 1, column: 1 };
const fit: IAutoMovieMotionGarmentFit = {
  type: "layer", layer: "panel/right",
  dressing: { type: "reference", target: "dressing", id: "coat", location, scope: [] },
  band: { joint: "hips", depth: 0.25 },
  solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 4, referenceSpeed: 1, maxSteps: 2 },
  colliders: [], selfCollision: true,
};
const layer: Products.ILayer = {
  id: fit.layer, origin: { ...zero, y: 1.25 }, stance: [],
  support: { clearance: 0.01, stretch: 0.1, fabric: {
    id: "sheet", density: 1, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
  } },
  rest: { rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], mass: [1, 2, 3], indices: [0, 2, 1],
    solver: { stretchCompliance: 0.125, dihedralCompliance: 0 } },
  cut: {
    name: "cut", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    density: 1, holds: [], sites: [], folds: [], overlays: [], placements: {},
    topology: {
      flat: [{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 1 }], panels: ["p", "p", "p"],
      particles: [0, 2, 1], indices: [0, 1, 2], masses: [1, 2, 3], seams: [],
      rims: [{ particles: [2, 1, 0], names: ["opening", "opening", "opening"] }],
    },
  },
  surface: { domain: "panel", step: 0, bounds: null,
    mesh: { positions: [], indices: [], normals: null, skin: null, uvs: null } },
};

/** A rig that stands upright in the dressing's stance, with its hips higher than the skin's. */
const rig: IRig = {
  parents: new Map([["hips", null]]), sites: new Map(), skeleton: { id: "rig", bones: [] },
  resolve: () => {
    const bones: IAutoMovieResolvedBone[] = [];
    const upright = { ...zero, w: 1 };
    bones[Index.hips] = { bone: "hips", localRotation: upright, worldPosition: { ...zero, y: 1.25 }, worldRotation: upright };
    return bones;
  },
};

function bind(
  input: IAutoMovieMotionGarmentFit,
  layers: Products["layers"],
  wearer: string = "person",
  joints: Products["wearer"]["joints"] = {},
  skin: Products["wearer"] = { positions: [], indices: [], joints: { hips: { ...zero, y: 1 }, ...joints } },
) {
  const reads: unknown[] = [];
  const products: Partial<Products> = { layers, wearer: skin };
  function product<const R extends Model.IProduct>(...[source, query]: R) {
    reads.push([source, query.type]);
    const name: R[1]["type"] = query.type;
    const value: Products[R[1]["type"]] | undefined = products[name];
    assert.ok(value);
    return { success: true as const, value };
  }
  const reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => {
    reads.push(filmSecond);
    const bones: IAutoMovieResolvedBone[] = [];
    bones[Index.hips] = { bone: "hips", localRotation: rotation,
      worldPosition: { ...zero, y: 3 }, worldRotation: rotation };
    return { success: true, value: {
      filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: [{ id: "person", root: { position: { ...zero, x: 5, z: 2 }, rotation }, bones,
        placement: null, frames: [], polygon: null, motion: null, clinical: null, velocity: null,
        angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null }],
    } };
  }, undefined, undefined, undefined, new Map([["person", rig]]));
  const scope = [{ type: "performance", id: "act" }, { type: "prop", id: "cape" }];
  const result = prepareGarmentDomain({ product }, reader, "cape", wearer, input, ["cloth"], scope);
  return { result, reads, scope };
}

test("a scoped dressing stands the sewn rows on the stance it was fitted in, whatever the entry pose is", () => {
  const { result, reads } = bind(fit, [{ ...layer, id: "other" }, layer]);
  assert.ok(result.success);
  const selection = { target: "dressing", id: "coat", scope: [] };
  assert.deepEqual(reads, [[selection, "layers"], [selection, "wearer"], 0]);
  const cloth = result.value;
  assert.deepEqual(cloth.rest, [5, -1.25, 2, 4, -1.25, 2, 5, -0.25, 2]);
  assert.deepEqual(cloth.mass, [1, 2, 3]);
  assert.deepEqual(cloth.indices, [0, 2, 1]);
  assert.deepEqual(cloth.rims, { opening: 2 });
  assert.deepEqual(cloth.solver, { ...fit.solver, ...layer.rest!.solver });
  assert.deepEqual(cloth.anchors.map((pin) => pin.particle), [0, 1]);
  const binding = cloth.anchors[1]!.binding;
  assert.ok(binding?.kind === "actor-bone");
  assert.equal(binding.actor, "person");
  assert.equal(binding.bone, "hips");
  assert.equal(binding.offset.x, 1);
  cloth.rest[0] = 7;
  cloth.mass[0] = 0;
  assert.equal(layer.rest!.rest[0], 0);
  assert.equal(layer.rest!.mass[0], 1);
});

test("a skin that faces +X is turned to the performer's front by its hips", () => {
  const { result } = bind(fit, [layer], "person", {
    leftUpperLeg: { x: 0, y: 1, z: -0.125 }, rightUpperLeg: { x: 0, y: 1, z: 0.125 },
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.rest.slice(3, 6), [5, -1.25, 3]);
});

test("a layer fitted at bind rest stands on the bone frames of its skin, turned to the performer's front", () => {
  const wearer: Products["wearer"] = {
    positions: [], indices: [],
    joints: { hips: { x: 0.5, y: 1, z: 0 }, leftUpperLeg: { x: 0, y: 1, z: -0.125 },rightUpperLeg: { x: 0, y: 1, z: 0.125 } },
    // Leaning aside about the skin's front, which is the performer's front +Z.
    frames: { hips: { position: { x: 0.5, y: 1, z: 0 }, rotation: { x: Math.sin(0.1), y: 0, z: 0, w: Math.cos(0.1) } } },
  };
  const { result } = bind(fit, [layer], "person", {}, wearer);
  assert.ok(result.success);
  // The skin's own height and place, and not those of the rig's straight stance.
  const near = (actual: readonly number[], expected: readonly number[]): void => {
    for (const [i, value] of expected.entries()) assert.ok(Math.abs(actual[i]! - value) < 1e-12, `${actual}`);
  };
  near(result.value.rest, [5, -1, 2, 5, -1, 3, 5, 0, 2]);
  const binding = result.value.anchors[1]!.binding;
  assert.ok(binding?.kind === "actor-bone");
  // Half a metre toward the skin's front lies on the axis that the bone leans about.
  near([binding.offset.x, binding.offset.y, binding.offset.z], [0.5, 0, 0]);

  const { result: bare } = bind(fit, [layer], "person", {}, { ...wearer, frames: {} });
  assert.ok(!bare.success);
  assert.match(bare.errors[0]!.reason, /no such bone/);
});

test("a band without a depth carries the cloth over and holds none of it", () => {
  const { result } = bind({ ...fit, band: { joint: "hips" } }, [layer]);
  const { result: held } = bind(fit, [layer]);
  assert.ok(result.success && held.success);
  assert.deepEqual(result.value.anchors, []);
  assert.deepEqual(result.value.rest, held.value.rest);
});

test("an inline dressing stays under its prop and missing material evidence skips the pose", () => {
  const inline: IAutoMovieMotionGarmentFit = { ...fit, dressing: {
    type: "dressing", id: "coat", location, layers: [],
    wearer: { type: "surface", positions: [], indices: [], joints: {} },
  } };
  for (const layers of [[], [{ ...layer, rest: null }]]) {
    const { result, reads, scope } = bind(inline, layers);
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["cloth", "layer"]);
    assert.deepEqual(reads, [[{ target: "dressing", id: "coat", scope }, "layers"]]);
  }
});

test("the band needs a real participant, measured joint and covered particle", () => {
  const invalid = bind({ ...fit, band: { ...fit.band, depth: -1 } }, [layer]);
  assert.ok(!invalid.result.success);
  assert.deepEqual(invalid.reads, []);
  for (const { result } of [
    bind(fit, [layer], "missing"),
    bind({ ...fit, band: { ...fit.band, joint: "chin" } }, [layer]),
    bind({ ...fit, band: { ...fit.band, depth: 0 } }, [layer]),
  ]) {
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments.slice(0, 2), ["cloth", "band"]);
  }
});
