import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshNormals } from "./humanLoftMeshNormals";

describe("humanLoftMeshNormals", () => {
  test("gives each vertex the unit, area-weighted sum of its faces' normals and an unused vertex zero", () => {
    // Triangle A (area 1/2) faces +Z; triangle B (area 2) faces +X; vertex 0 is shared.
    const context: IAutoMovieHumanLoftMesh.IContext = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 2, 9, 9, 9],
      indices: [0, 1, 2, 0, 3, 4],
      groups: [],
    };
    const normals: number[] = humanLoftMeshNormals(context);
    assert.deepEqual(normals.slice(3, 6), [0, 0, 1]);
    assert.deepEqual(normals.slice(9, 12), [1, 0, 0]);
    // Shared: (0, 0, 1) from A's cross product of length 1 plus (4, 0, 0) from B's.
    const length: number = Math.hypot(4, 1);
    assert.deepEqual(normals.slice(0, 3), [4 / length, 0, 1 / length]);
    assert.deepEqual(normals.slice(15, 18), [0, 0, 0]);
  });
});
