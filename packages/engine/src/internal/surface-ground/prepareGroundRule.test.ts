import type { IAutoMovieHeightRule } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareGroundRule } from "./prepareGroundRule";

describe("prepareGroundRule", () => {
  test("reads fixed plane inputs once and samples height and normal in any order", () => {
    const reads = { originHeight: 0, slopeX: 0, slopeZ: 0 };
    const plane: IAutoMovieHeightRule.IPlane = {
      kind: "plane",
      get originHeight(): number {
        ++reads.originHeight;
        return 3;
      },
      get slopeX(): number {
        ++reads.slopeX;
        return 2;
      },
      get slopeZ(): number {
        ++reads.slopeZ;
        return -2;
      },
    };
    const { height, sample } = prepareGroundRule(plane);
    const preparedReads = { originHeight: 1, slopeX: 1, slopeZ: 1 };
    assert.deepEqual(reads, preparedReads);

    // The plane is y = 3 + 2x - 2z. Its upward normal is (-2, 1, 2) / 3.
    const queries: readonly (readonly [number, number, number])[] = [
      [4, 1, 9],
      [-1, 2, -3],
      [0, 0, 3],
      [4, 1, 9],
    ];
    for (const [x, z, expected] of queries) {
      assert.equal(height(x, z), expected);
      const result = sample(x, z);
      assert.equal(result.height, expected);
      assert.ok(result.normal);
      assert.ok(Math.abs(result.normal.x + 2 / 3) <= 1e-12);
      assert.ok(Math.abs(result.normal.y - 1 / 3) <= 1e-12);
      assert.ok(Math.abs(result.normal.z - 2 / 3) <= 1e-12);
    }
    assert.deepEqual(reads, preparedReads);
  });
});
