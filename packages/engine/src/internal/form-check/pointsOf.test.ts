import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieMesh } from "@automovie/interface";
import { pointsOf } from "./pointsOf";

describe("pointsOf", () => {
  test("reads every flat XYZ vertex as one point in order", () => {
    const mesh = { positions: [1, 2, 3, -4, 5, -6], indices: [], normals: null, uvs: null, skin: null } as unknown as IAutoMovieMesh;
    assert.deepEqual(pointsOf(mesh), [{ x: 1, y: 2, z: 3 }, { x: -4, y: 5, z: -6 }]);
  });
});
