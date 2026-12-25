import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solidMeshCreate } from "./solidMeshCreate";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

const solidMeshLoopAligned = AutoMovieGeometrySolidMeshOperations.solidMeshLoopAligned;

// Vertices 0..3: a unit square loop counter-clockwise in z = 0.
// Vertices 4..7: the same square raised to z = 0.1, listed from (1,1).
function mesh(): IAutoMovieSolidMesh.IMesh {
  const value: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
  value.positions.push(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0);
  value.positions.push(1, 1, 0.1, 0, 1, 0.1, 0, 0, 0.1, 1, 0, 0.1);
  return value;
}

describe("solidMeshLoopAligned", (): void => {
  test("starts the cycle at the vertex nearest the loop head", (): void => {
    assert.deepEqual(solidMeshLoopAligned(mesh(), [0, 1, 2, 3], [4, 5, 6, 7]), [6, 7, 4, 5]);
  });

  test("reverses a cycle that runs against the loop", (): void => {
    // 7 6 5 4 runs (1,0) (0,0) (0,1) (1,1): clockwise.
    assert.deepEqual(solidMeshLoopAligned(mesh(), [0, 1, 2, 3], [7, 6, 5, 4]), [6, 7, 4, 5]);
  });
});
