import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelConnection, IAutoMovieModelElement, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import { modelForms } from "../model-form/modelForms";
import type { IModelInput } from "../model-runtime/IModelInput";
import { modelResult } from "../model-runtime/modelResult";
import { placeModel } from "../model-runtime/placeModel";
import { identity } from "../rigid-transforms/transform";
import { clearanceReach } from "./clearanceReach";
import { clearanceSolid } from "./clearanceSolid";
import { convexClearance } from "./convexClearance";

type Layout = ReturnType<typeof placeModel>;
const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const clear: IAutoMovieModelConnection.IClear = { parts: ["support"], gap: 0, toward: up };
const ball: IAutoMovieModelElement = { id: "ball", shape: { type: "sphere", radius: 1 } };
const cube: IAutoMovieModelElement = { id: "support", shape: { type: "box", width: 2, height: 2, depth: 2 } };
const support: IAutoMovieModelElement = { ...ball, id: "support" };

function layout(
  parts: IModelInput["parts"], connections: IModelInput["connections"],
): ReturnType<typeof modelResult<Layout>> {
  const input: IModelInput = {
    id: "fit", name: "fit", family: "fit", dimensions: {}, stands: false, physics: null,
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts, connections, sites: [], joints: [], lines: [], images: [], materials: [], fragments: [],
  };
  return modelResult("model.assembly", (issues) => placeModel(input, (shape, physical, index) =>
    issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues));
}

function placed(parts: IModelInput["parts"], connections: IModelInput["connections"]): Layout {
  const result: ReturnType<typeof layout> = layout(parts, connections);
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  return result.value;
}

test("a remote obstacle misses the line and signed first contact survives a change of nominal height", (): void => {
  for (const y of [-9, 0, 12]) {
    const model: Layout = placed([ball, support, { ...ball, id: "other" }], [
      { parent: { part: null, offset: { x: 3, y } }, child: { part: "ball" },
        clear: { parts: ["other", "support"], toward: { x: 0, y: 7, z: 0 }, gap: 3 } },
      { parent: { part: null, offset: { x: 7, y: 20, z: 4 } }, child: { part: "other" } },
    ]);
    // The first pair misses despite overlap of both transverse slabs.
    // The other pair has centre distance 5 and horizontal separation 3.
    assert.ok(vclose(model.anchor({ part: "ball" }).translation, { x: 3, y: 4, z: 0 }, PLACEMENT_ACCURACY));
  }
});

test("a single tangent is support and the adjacent exterior line is a miss", (): void => {
  function tangent(x: number): ReturnType<typeof layout> {
    return layout([support, ball], [
      { parent: { part: null, offset: { x, y: 1 } }, child: { part: "ball" }, clear },
    ]);
  }
  const touch: ReturnType<typeof layout> = tangent(2);
  assert.ok(touch.success);
  assert.ok(nclose(touch.value.anchor({ part: "ball" }).translation.y, 0, PLACEMENT_ACCURACY));
  const inside: ReturnType<typeof layout> = tangent(2 - Number.EPSILON);
  assert.ok(inside.success);
  assert.ok(inside.value.anchor({ part: "ball" }).translation.y > 0);
  const outside: ReturnType<typeof layout> = tangent(2 + 2 * Number.EPSILON);
  assert.ok(!outside.success);
  assert.deepEqual(outside.errors[0]!.segments, ["connections", 0, "clear"]);
  assert.match(outside.errors[0]!.reason, /No supporting contact.*ball.*support/);
  // The ball is drawn where its connection holds it.
  assert.deepEqual(outside.value!.anchor({ part: "ball" }).translation, { x: 2 + 2 * Number.EPSILON, y: 1, z: 0 });
});

test("a diagonal cast reaches the first corner of a box from either side", (): void => {
  for (const sign of [-1, 1]) {
    const model: Layout = placed([cube, { ...cube, id: "cap" }], [
      { parent: { part: null }, child: { part: "cap" },
        clear: { ...clear, toward: { x: sign, y: -sign, z: 0 } } },
    ]);
    assert.ok(vclose(model.anchor({ part: "cap" }).translation,
      { x: 2 * sign, y: -2 * sign, z: 0 }, PLACEMENT_ACCURACY));
  }
});

test("a sphere clears a box edge by Euclidean distance even with a nominal overlap", (): void => {
  const model: Layout = placed([cube, { ...ball, shape: { type: "sphere", radius: 4 } }], [
    { parent: { part: null, offset: { x: 4 } }, child: { part: "ball" }, clear: { ...clear, gap: 1 } },
  ]);
  assert.ok(vclose(model.anchor({ part: "ball" }).translation, { x: 4, y: 5, z: 0 }, PLACEMENT_ACCURACY));
});

test("a ball rests on the inclined face of a convex prism", (): void => {
  const model: Layout = placed([ball, { id: "support", shape: {
    type: "convex", points: [-2, 2].flatMap((z: number) =>
      [{ x: -2, y: -2, z }, { x: 2, y: -2, z }, { x: -2, y: 2, z }]),
  } }], [{ parent: { part: null }, child: { part: "ball" }, clear }]);
  // At distance one from x + y = 0 the centre on the Y axis is at sqrt(2).
  assert.ok(nclose(model.anchor({ part: "ball" }).translation.y, Math.SQRT2, PLACEMENT_ACCURACY));
});

test("a flat cylinder end meets a capsule cap without adding a second cap", (): void => {
  const model: Layout = placed([
    { id: "support", shape: { type: "capsule", height: 2, radius: 1 } },
    { id: "beam", shape: { type: "cylinder", height: 1, radius: 0.25 } },
  ], [{ parent: { part: null }, child: { part: "beam" }, clear }]);
  assert.ok(nclose(model.anchor({ part: "beam", align: { y: "min" } }).translation.y, 2, PLACEMENT_ACCURACY));
});

test("a selected path feature excludes the upper support cell", (): void => {
  const rail: IAutoMovieModelElement = {
    id: "support", features: { lower: 0 },
    shape: { type: "path", points: [0, 2, 4].map((y: number) => ({ x: 0, y, z: 0 })), radius: 0.25, round: true },
  };
  for (const feature of [0, "lower"]) {
    const model: Layout = placed([rail, ball], [
      { parent: { part: null }, child: { part: "ball" },
        clear: { ...clear, parts: [{ path: ["support"], feature }] } },
    ]);
    assert.ok(nclose(model.anchor({ part: "ball" }).translation.y, 3.25, PLACEMENT_ACCURACY));
  }
});

test("a hanging strut stops its carrier and a dependent anchor follows the whole group", (): void => {
  const hook: IAutoMovieModelElement = { id: "hook", shape: {
    type: "strut", radius: 0.25, round: true,
    from: { part: "ball", offset: { x: -1, y: -3 } }, to: { part: "ball", offset: { x: 1, y: -3 } },
  } };
  for (const parts of [[ball, hook, cube], [hook, cube, ball]]) {
    const model: Layout = placed([...parts, { ...ball, id: "tip" }], [
      { parent: { part: null }, child: { part: "ball" }, clear: { ...clear, gap: 0.25, with: ["hook"] } },
      { parent: { part: "hook", align: { y: "max" } }, child: { part: "tip" } },
    ]);
    assert.ok(nclose(model.anchor({ part: "ball" }).translation.y, 4.5, PLACEMENT_ACCURACY));
    assert.ok(vclose(model.anchor({ part: "tip" }).translation, { x: 1, y: 1.5, z: 0 }, PLACEMENT_ACCURACY));
  }
});

test("clearance translates both ends of a flat strut and preserves its span", (): void => {
  const model: Layout = placed([cube, { id: "bridge", shape: {
    type: "strut", section: { width: 0.5, depth: 1 },
    from: { part: null, offset: { x: -2 } }, to: { part: null, offset: { x: 2 } },
    clear: { ...clear, gap: 0.25 },
  } }], []);
  assert.ok(vclose(model.anchor({ part: "bridge", align: { y: "min" } }).translation,
    { x: -2, y: 1.5, z: 0 }, PLACEMENT_ACCURACY));
  assert.ok(vclose(model.anchor({ part: "bridge", align: { y: "max" } }).translation,
    { x: 2, y: 1.5, z: 0 }, PLACEMENT_ACCURACY));
});

test("one support can stop a connected member while the carrier misses both supports", (): void => {
  for (const parts of [["support", "post"], ["post", "support"]]) {
    const model: Layout = placed([support, ball, { ...ball, id: "load" }, { ...ball, id: "post" }], [
      { parent: { part: null, offset: { x: 5 } }, child: { part: "ball" },
        clear: { ...clear, parts, with: ["load"] } },
      { parent: { part: "ball", offset: { x: -5, y: -1 } }, child: { part: "load" } },
      { parent: { part: null, offset: { y: 4 } }, child: { part: "post" } },
    ]);
    assert.ok(vclose(model.anchor({ part: "ball" }).translation, { x: 5, y: 7, z: 0 }, PLACEMENT_ACCURACY));
    assert.ok(vclose(model.anchor({ part: "load" }).translation, { x: 0, y: 6, z: 0 }, PLACEMENT_ACCURACY));
  }
});

test("a drawn support cannot silently supply a collider for a strut", (): void => {
  const result: ReturnType<typeof layout> = layout([{ ...cube, drawn: true }, { id: "bridge", shape: {
    type: "strut", radius: 0.25, round: true, clear,
    from: { part: null, offset: { x: -2 } }, to: { part: null, offset: { x: 2 } },
  } }], []);
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["parts", 1, "shape", "clear"]);
  assert.match(result.errors[0]!.reason, /support/);
});

test("invalid clearance and unresolved travel retain their causes", (): void => {
  const cases: [IAutoMovieModelConnection.IClear, number, RegExp][] = [
    [{ ...clear, gap: -1 }, 0, /gap/],
    [{ ...clear, toward: { x: 0, y: 0, z: 0 } }, 0, /direction/],
    // At 2^55 the previous representable height is four metres lower.
    [clear, 2 ** 55, /ball.*position uncertainty/],
  ];
  for (const [request, y, reason] of cases) {
    const result: ReturnType<typeof layout> = layout([ball, support], [
      { parent: { part: null, offset: { y } }, child: { part: "ball" }, clear: request },
    ]);
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["connections", 0, "clear"]);
    assert.match(result.errors[0]!.reason, reason);
  }
});

test("WR-R3/G16: convexClearance honors caller distance tolerance with bounded steps", (): void => {
  // Two rounded cylinders grazing near tangent (offset X = 1.9999 for unit radius):
  // Newton at 64*EPS takes many extra iterations, while tolerance=1e-4 stops early within 1e-4 m.
  const cylA = clearanceSolid("a", identity(), {
    frame: identity(),
    solid: {
      id: "a",
      kind: "capsule",
      radius: 1,
      halfLength: 0.5,
      material: "wood",
      transform: { position: { x: 1.9999, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  });
  const cylB = clearanceSolid("b", identity(), {
    frame: identity(),
    solid: {
      id: "b",
      kind: "capsule",
      radius: 1,
      halfLength: 0.5,
      material: "wood",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  });
  const reach = clearanceReach(cylA, cylB, up, 0);
  assert.ok(reach !== null);
  let vertexReads: number = 0;
  const countedCore = {
    ...cylA.core,
    get vertices() {
      ++vertexReads;
      return cylA.core.vertices;
    },
  };
  const countedA = { ...cylA, core: countedCore };
  const exact = convexClearance(cylA, cylB, up, 0, reach);
  assert.ok(exact !== null);
  vertexReads = 0;
  const coarse = convexClearance(countedA, cylB, up, 0, reach, 1e-4);
  assert.ok(coarse !== null);
  assert.ok(Math.abs(coarse - exact) <= 2e-3, `coarse=${coarse} vs exact=${exact}`);
  // At 64*EPS grazing curvature needs ~14+ separateCores calls (many vertex reads); tolerance=1e-4 stops in <= 6 steps.
  const coarseReads: number = vertexReads;
  vertexReads = 0;
  convexClearance(countedA, cylB, up, 0, reach, 64 * Number.EPSILON);
  const tightReads: number = vertexReads;
  assert.ok(
    coarseReads < tightReads,
    `WR-R3/G16: caller tolerance 1e-4 must use fewer core evaluations (${coarseReads}) than 64*EPS (${tightReads})`,
  );
});

test("convexClearance bisection fallback rejects far-side midpoints instead of crossing the obstruction", (): void => {
  // Strictly convex quartic-profile hull x = 1 - t^4 with geometrically refined vertices near t = 0:
  // Newton shrinks y by ~3/4 per step and reaches BISECT_AFTER=24 with left >> rounding while low=-2 puts mid on the far (-Y) side.
  const ts: number[] = [0];
  let cur: number = 1;
  for (let k: number = 0; k < 36; ++k) {
    ts.push(cur, -cur);
    cur *= 0.75;
  }
  const pts: IAutoMovieVector3[] = [];
  for (const t of ts) {
    const t2: number = t * t;
    const x: number = 1 - t2 * t2;
    pts.push({ x, y: t, z: -0.2 }, { x, y: t, z: 0.2 });
  }
  const fixed = clearanceSolid("fixed", identity(), {
    frame: identity(),
    solid: {
      id: "fixed",
      kind: "hull",
      points: pts,
      material: "wood",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  });
  const moving = clearanceSolid("moving", identity(), {
    frame: identity(),
    solid: {
      id: "moving",
      kind: "sphere",
      radius: 0.1,
      material: "wood",
      transform: { position: { x: 1.1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  });
  const got: number | null = convexClearance(
    moving,
    fixed,
    up,
    0,
    [-2, 1],
    64 * Number.EPSILON,
  );
  assert.ok(got !== null, "expected approach-side tangent clearance near 0, got null");
  assert.ok(got >= -1e-4 && got <= 0.05, `got ${got}, expected near 0`);
});
