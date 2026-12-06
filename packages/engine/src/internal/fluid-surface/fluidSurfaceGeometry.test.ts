import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fluidSurfaceGeometry } from "./fluidSurfaceGeometry";

/** A flat 2 x 2 pond of 2 m cells from origin (0, 1, 0) over a level bed. */
const pond: IAutoMovieFluidDomain = {
  version: 1,
  id: "pond",
  units: "meter",
  grid: { columns: 2, rows: 2, cellX: 2, cellZ: 2, origin: { x: 0, y: 1, z: 0 } },
  solver: {
    fixedStepDuration: 0.1,
    gravity: 10,
    drag: 0,
    dryDepth: 0.01,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0, 0, 0],
  depth: [0.5, 0.5, 0.5, 0.5],
  solid: [false, false, false, false],
  sources: [],
  drains: [],
  sprays: [],
};

function still(depth: number[], domain: string = "pond"): IAutoMovieFluidState {
  return {
    domain,
    step: 4,
    time: 0.4,
    depth,
    velocityX: [0, 2, 0, 0, 0, 0],
    velocityZ: [0, 0, 0, 0, 0, 0],
    volume: 0,
    sourceVolume: 0,
    drainVolume: 0,
    outflowVolume: 0,
  };
}

test("draws one vertex per cell centre at its free surface and one wet quad", () => {
  const surface: IAutoMovieFluidSurface = fluidSurfaceGeometry({
    domain: pond,
    state: still([0.5, 0.5, 0.5, 0.5]),
  });
  assert.equal(surface.domain, "pond");
  assert.equal(surface.step, 4);
  assert.deepEqual(surface.mesh.positions, [1, 1.5, 1, 3, 1.5, 1, 1, 1.5, 3, 3, 1.5, 3]);
  // A level surface has zero slopes, negated into -0 on x and z.
  assert.deepEqual(surface.mesh.normals, [-0, 1, -0, -0, 1, -0, -0, 1, -0, -0, 1, -0]);
  assert.deepEqual(surface.mesh.uvs, [0, 0, 1, 0, 0, 1, 1, 1]);
  assert.deepEqual(surface.mesh.indices, [0, 2, 1, 1, 2, 3]);
  assert.deepEqual(surface.bounds, { min: { x: 1, y: 1.5, z: 1 }, max: { x: 3, y: 1.5, z: 3 } });
  // Cell 0 averages its west face 0 and east face 2.
  assert.deepEqual(surface.flow, [1, 0, 1, 0, 0, 0, 0, 0]);
});

test("draws no quad and no bounds once a corner is at or below dry depth", () => {
  const surface = fluidSurfaceGeometry({ domain: pond, state: still([0.5, 0.01, 0.5, 0.5]) });
  assert.deepEqual(surface.mesh.indices, []);
  assert.equal(surface.bounds, null);
});

test("refuses a state of another domain", () => {
  assert.throws(
    () => fluidSurfaceGeometry({ domain: pond, state: still([0.5, 0.5, 0.5, 0.5], "lake") }),
    { message: 'fluid domain "pond" cannot draw a surface from a state of "lake"' },
  );
});
