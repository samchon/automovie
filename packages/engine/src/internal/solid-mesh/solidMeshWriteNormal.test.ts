import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidMeshWriteNormal } from "./solidMeshWriteNormal";

describe("solidMeshWriteNormal", (): void => {
  test("returns the unnormalized edge cross product in index order", (): void => {
    const mesh = { positions: [1, 1, 1, 3, 1, 1, 1, 4, 1] };
    assert.deepEqual(solidMeshWriteNormal(mesh, [0, 1, 2]), [0, 0, 6]);
    assert.deepEqual(solidMeshWriteNormal(mesh, [0, 2, 1]), [0, 0, -6]);
  });

  test("a degenerate triangle has the zero normal", (): void => {
    const mesh = { positions: [0, 0, 0, 1, 1, 1, 2, 2, 2] };
    assert.deepEqual(solidMeshWriteNormal(mesh, [0, 1, 2]), [0, 0, 0]);
  });
});
