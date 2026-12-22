import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryRigidTransform as Rigid, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel as Model,
  IAutoMovieMotionGarmentFit,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieModelProducts as Products,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRig } from "../performance/retainedRigs";
import { prepareWornGarment } from "./prepareWornGarment";

const zero = { x: 0, y: 0, z: 0 };
const upright = { ...zero, w: 1 };
const CLEARANCE: number = 0.01;

/** Hips one metre up with one leg that swings forward by an angle in radians. */
function pose(angle: number): IAutoMovieResolvedBone[] {
  const bones: IAutoMovieResolvedBone[] = [];
  const turn = { x: -Math.sin(angle / 2), y: 0, z: 0, w: Math.cos(angle / 2) };
  bones[Index.hips] = { bone: "hips", localRotation: upright, worldPosition: { ...zero, y: 1 }, worldRotation: upright };
  bones[Index.leftUpperLeg] = { bone: "leftUpperLeg", localRotation: turn,
    worldPosition: { x: 0.1, y: 1, z: 0 }, worldRotation: turn };
  bones[Index.leftLowerLeg] = { bone: "leftLowerLeg", localRotation: upright, worldRotation: turn,
    worldPosition: Rigid.preparePoint({ position: { x: 0.1, y: 1, z: 0 }, rotation: turn })({ x: 0, y: -0.5, z: 0 }) };
  return bones;
}

test("the solids walk from the fitted stance to the entry pose on arcs finer than the clearance", () => {
  const rig: IRig = {
    parents: new Map([["hips", null], ["leftUpperLeg", "hips"], ["leftLowerLeg", "leftUpperLeg"]]), sites: new Map(),
    skeleton: { id: "rig", bones: [] }, resolve: () => pose(0),
    geometry: { joints: [], collisionExclusions: [], segments: [
      { bone: "hips", shapes: [] },
      { bone: "leftLowerLeg", shapes: [{ id: "shin", material: "", kind: "sphere", radius: 0.05,
        transform: { position: zero, rotation: upright } }] },
    ] },
  };
  const layers: Products["layers"] = [{
    id: "panel", origin: zero, stance: [], rest: { rest: [], mass: [], indices: [],
      solver: { stretchCompliance: 0, dihedralCompliance: 0 } },
    support: { clearance: CLEARANCE, stretch: 0.1, fabric: {
      id: "sheet", density: 1, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.0001, damping: 0,
    } },
    cut: { name: "cut", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [], density: 1,
      holds: [], sites: [], folds: [], overlays: [], placements: {},
      topology: { flat: [], panels: [], particles: [], indices: [], masses: [], seams: [], rims: [] } },
    surface: { domain: "panel", step: 0, bounds: null,
      mesh: { positions: [], indices: [], normals: null, skin: null, uvs: null } },
  }];
  const products: Partial<Products> = { layers, wearer: { positions: [], indices: [], joints: {} } };
  const model = { product<const R extends Model.IProduct>(...[, query]: R) {
    const name: R[1]["type"] = query.type;
    const value: Products[R[1]["type"]] | undefined = products[name];
    assert.ok(value);
    return { success: true as const, value };
  } };
  const root = { position: { x: 2, y: 0, z: 0 }, rotation: upright };
  const reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => ({ success: true, value: {
    filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
    performers: [{ id: "person", root, bones: pose(1 + filmSecond), placement: null, frames: [], polygon: null,
      motion: null, clinical: null, velocity: null, angularVelocity: null, surfaces: [], bindings: [], travel: [],
      limbs: [], layers: [], coverage: null }],
  } }), undefined, undefined, undefined, new Map([["person", rig]]));
  const fit: IAutoMovieMotionGarmentFit = {
    type: "layer", layer: "panel", band: { joint: "hips", depth: 0 }, colliders: [], selfCollision: true,
    dressing: { type: "reference", target: "dressing", id: "coat", location: { file: "a.ts", line: 1, column: 1 }, scope: [] },
    solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 1, referenceSpeed: 1, maxSteps: 2 },
  };
  const domain: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, id: "coat", units: "meter", rest: [], mass: [], indices: [], states: [],
    anchors: [], colliders: [], wind: null, selfCollision: true, solver: { ...fit.solver, stretchCompliance: 0 },
  };
  const boundaries = [0, 1, 2].map((step) => ({ step, anchors: [], capsules: [] }));
  const result = prepareWornGarment({ model, reader, wearer: "person", fit, domain, boundaries, path: [] });
  assert.ok(result.success, JSON.stringify(result));
  const { solids, approach, frames } = result.value;
  assert.deepEqual(solids.map(({ id, parent }) => [id, parent]),
    [["hips", null], ["leftUpperLeg", "hips"], ["leftLowerLeg", "hips"]]);
  const place = (angle: number) => V.add(root.position, pose(angle)[Index.leftLowerLeg]!.worldPosition);
  for (const [step, row] of frames.entries()) assert.ok(V.distance(row[2]!.position, place(1 + step / 4)) < 1e-12);
  assert.ok(V.distance(approach[0]![2]!.position, place(0)) < 1e-12);
  assert.ok(V.distance(approach.at(-1)![2]!.position, place(1)) < 1e-12);
  for (const [i, row] of approach.entries()) {
    const knee = row[2]!.position;
    assert.ok(Math.abs(V.distance(knee, row[1]!.position) - 0.5) < 1e-12);
    const next = approach[i + 1]?.[2]!.position;
    if (next) assert.ok(0.5 - V.distance(V.scale(V.add(knee, next), 0.5), row[1]!.position) <= CLEARANCE);
  }
});
