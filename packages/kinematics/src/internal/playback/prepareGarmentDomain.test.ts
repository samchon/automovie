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
  id: fit.layer, origin: { ...zero, y: 1.25 },
  rest: { rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], mass: [1, 2, 3], indices: [0, 2, 1],
    solver: { stretchCompliance: 0.125, dihedralCompliance: 0 } },
  cut: {
    name: "cut", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
    density: 1, holds: [], sites: [], placements: {},
    topology: {
      flat: [{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 1 }], panels: ["p", "p", "p"],
      particles: [0, 2, 1], indices: [0, 1, 2], masses: [1, 2, 3], seams: [],
      rims: [{ particles: [2, 1, 0], names: ["opening", "opening", "opening"] }],
    },
  },
  surface: { domain: "panel", step: 0, bounds: null,
    mesh: { positions: [], indices: [], normals: null, skin: null, uvs: null } },
};

function bind(input: IAutoMovieMotionGarmentFit, layers: Products["layers"], wearer: string = "person") {
  const reads: unknown[] = [];
  const products: Partial<Products> = {
    layers, wearer: { positions: [], indices: [], joints: { hips: { ...zero, y: 1 } } },
  };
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
  });
  const scope = [{ type: "performance", id: "act" }, { type: "prop", id: "cape" }];
  const result = prepareGarmentDomain({ product }, reader, "cape", wearer, input, ["cloth"], scope);
  return { result, reads, scope };
}

test("a scoped dressing places the sewn rows and binds the inclusive band in the entry bone frame once", () => {
  const { result, reads } = bind(fit, [{ ...layer, id: "other" }, layer]);
  assert.ok(result.success);
  const selection = { target: "dressing", id: "coat", scope: [] };
  assert.deepEqual(reads, [[selection, "layers"], [selection, "wearer"], 0]);
  const cloth = result.value;
  assert.deepEqual(cloth.rest, [5, -3, 2, 4, -3, 2, 5, -2, 2]);
  assert.deepEqual(cloth.mass, [1, 2, 3]);
  assert.deepEqual(cloth.indices, [0, 2, 1]);
  assert.deepEqual(cloth.rims, { opening: 2 });
  assert.deepEqual(cloth.solver, { ...fit.solver, ...layer.rest!.solver });
  assert.deepEqual(cloth.anchors.map((pin) => pin.particle), [0, 1]);
  const binding = cloth.anchors[1]!.binding;
  assert.ok(binding?.kind === "actor-bone");
  assert.equal(binding.actor, "person");
  assert.equal(binding.bone, "hips");
  assert.equal(binding.offset.x, -1);
  cloth.rest[0] = 7;
  cloth.mass[0] = 0;
  assert.equal(layer.rest!.rest[0], 0);
  assert.equal(layer.rest!.mass[0], 1);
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
