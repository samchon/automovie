import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFreeSurfaceAt } from "./prepareFreeSurfaceAt";

/** Two 1 m x 2 m cells in one row, from origin (1, 0.5, 2). */
function pond(bed: number[], depth: number[]): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pond",
    units: "meter",
    grid: { columns: 2, rows: 1, cellX: 1, cellZ: 2, origin: { x: 1, y: 0.5, z: 2 } },
    solver: {
      fixedStepDuration: 0.01,
      gravity: 9.8,
      drag: 0,
      dryDepth: 0.001,
      referenceDepth: 1,
      maxSteps: 100,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed,
    depth,
    solid: [false, false],
    sources: [],
    drains: [],
    sprays: [],
  };
}

test("reads origin height plus bed plus depth of the cell under the point", () => {
  const at = prepareFreeSurfaceAt(pond([0.25, -0.5], [0.125, 1]));
  assert.equal(at({ x: 1.5, y: 0, z: 3 }), 0.875);
  assert.equal(at({ x: 2.5, y: 99, z: 2 }), 1);
  assert.equal(at({ x: 1, y: 0, z: 2 }), 0.875);
});

test("answers null outside the lattice on either axis", () => {
  const at = prepareFreeSurfaceAt(pond([0, 0], [1, 1]));
  assert.equal(at({ x: 0.99, y: 0, z: 3 }), null);
  assert.equal(at({ x: 3, y: 0, z: 3 }), null);
  assert.equal(at({ x: 1.5, y: 0, z: 1.99 }), null);
  assert.equal(at({ x: 1.5, y: 0, z: 4 }), null);
});

test("answers null for a cell missing its bed or depth sample", () => {
  assert.equal(prepareFreeSurfaceAt(pond([0], [1, 1]))({ x: 2.5, y: 0, z: 3 }), null);
  assert.equal(prepareFreeSurfaceAt(pond([0, 0], [1]))({ x: 2.5, y: 0, z: 3 }), null);
});
