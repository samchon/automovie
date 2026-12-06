import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathMultiply } from "./humanSkeletonMathMultiply";

describe("humanSkeletonMathMultiply", () => {
  test("follows Hamilton's rules i j = k, j i = -k and i i = -1", () => {
    assert.deepEqual(humanSkeletonMathMultiply([1, 0, 0, 0], [0, 1, 0, 0]), [0, 0, 1, 0]);
    assert.deepEqual(humanSkeletonMathMultiply([0, 1, 0, 0], [1, 0, 0, 0]), [0, 0, -1, 0]);
    assert.deepEqual(humanSkeletonMathMultiply([1, 0, 0, 0], [1, 0, 0, 0]), [0, 0, 0, -1]);
  });

  test("leaves a quaternion unchanged under the identity on the left", () => {
    assert.deepEqual(humanSkeletonMathMultiply([0, 0, 0, 1], [1, 2, 3, 4]), [1, 2, 3, 4]);
  });

  test("multiplies general quaternions term by term", () => {
    // (1 + 2i + 3j + 4k)(5 + 6i + 7j + 8k) = -60 + 12i + 30j + 24k, written (x, y, z, w).
    assert.deepEqual(humanSkeletonMathMultiply([2, 3, 4, 1], [6, 7, 8, 5]), [12, 30, 24, -60]);
  });
});
