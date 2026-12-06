import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyBernsteinVector } from "./multiplyBernsteinVector";

describe("multiplyBernsteinVector", () => {
  test("multiplies each coordinate by the scalar polynomial", () => {
    // (1 - t) * (2, 0, 4t) = (2 - 2t, 0, 4t(1 - t)): x [2, 1, 0], z [0, 2, 0].
    assert.deepEqual(
      multiplyBernsteinVector([1, 0], [[2, 0, 0], [2, 0, 4]]),
      [[2, 0, 0], [1, 0, 2], [0, 0, 0]],
    );
  });
});
