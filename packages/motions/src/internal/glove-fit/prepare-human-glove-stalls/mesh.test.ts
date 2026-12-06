import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mesh } from "./mesh";

describe("mesh", () => {
  test("keeps the positions and copies the indices into a bare mesh", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const indices: readonly number[] = [0, 1, 2];
    const built: IAutoMovieMesh = mesh(positions, indices);
    assert.equal(built.positions, positions);
    assert.notEqual(built.indices, indices);
    assert.deepEqual(built, {
      positions,
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    });
  });
});
