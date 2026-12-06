import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanF1JointsToward } from "./humanF1JointsToward";

describe("humanF1JointsToward", () => {
  test("runs the length along the mean of the segments' unit directions, whatever their lengths", () => {
    // Unit directions +x and +y average to (1, 1, 0) / 2, whose direction is (1, 1, 0) / sqrt 2.
    const point = humanF1JointsToward(
      [1, 2, 3],
      [
        [[0, 0, 0], [5, 0, 0]],
        [[4, 4, 4], [4, 7, 4]],
      ],
      Math.SQRT2,
    );
    [2, 3, 3].forEach((expected: number, k: number): void =>
      assert.ok(Math.abs((point[k] ?? NaN) - expected) <= 1e-12, `${point}`),
    );
  });

  test("follows a single segment's direction exactly", () => {
    assert.deepEqual(humanF1JointsToward([0, 0, 0], [[[1, 1, 1], [1, 1, -9]]], 4), [0, 0, -4]);
  });
});
