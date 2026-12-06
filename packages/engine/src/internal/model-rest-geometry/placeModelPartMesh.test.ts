import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeModelPartMesh } from "./placeModelPartMesh";

const MESH: IAutoMovieMesh = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: null, skin: null, targets: [] };

describe("placeModelPartMesh", () => {
  test("returns the mesh itself without a matrix", () => {
    assert.equal(placeModelPartMesh(MESH, null, "part"), MESH);
  });

  test("places each position by a column-major matrix and keeps the other fields", () => {
    // Scale by 2 and translate by (1, 2, 3).
    const matrix: number[] = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 1, 2, 3, 1];
    const placed = placeModelPartMesh(MESH, matrix, "part");
    assert.deepEqual(placed, { ...MESH, positions: [1, 2, 3, 3, 2, 3, 1, 4, 3] });
    assert.deepEqual(MESH.positions, [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  });

  test("refuses positions that are not whole triples or indices outside the mesh", () => {
    assert.throws(() => placeModelPartMesh({ ...MESH, positions: [0, 0] }, null, "part"), /part needs positions in whole xyz triples/);
    assert.throws(() => placeModelPartMesh({ ...MESH, indices: [0, 1, 3] }, null, "part"));
  });
});
