import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshCreate } from "./solidMeshCreate";
import { solidMeshWriteVertex } from "./solidMeshWriteVertex";

describe("solidMeshWriteVertex", (): void => {
  test("appends the position and owner chart and returns the vertex ordinal", (): void => {
    const mesh: IAutoMovieSolidMesh.IMesh = solidMeshCreate();
    assert.equal(solidMeshWriteVertex(mesh, [1, 2, 3], 0, 0.25, 0.5), 0);
    assert.equal(solidMeshWriteVertex(mesh, [4, 5, 6], 2, 1, 0), 1);
    assert.deepEqual(mesh.positions, [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(mesh.coordinates, [0, 0.25, 0.5, 2, 1, 0]);
  });
});
