import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { preparePivot } from "./preparePivot";

describe("preparePivot", () => {
  test("rotates then translates the loop point onto the frame", () => {
    // A half turn about +z maps (1, 2, 3) to (-1, -2, 3) before the move.
    const placed: IAutoMovieVector3 = preparePivot({ x: 1, y: 2, z: 3 })({
      position: { x: 10, y: 20, z: 30 },
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    });
    assert.ok(Math.abs(placed.x - 9) < 1e-12);
    assert.ok(Math.abs(placed.y - 18) < 1e-12);
    assert.ok(Math.abs(placed.z - 33) < 1e-12);
  });
});
