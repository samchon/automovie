import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addBernsteinScalar } from "./addBernsteinScalar";

describe("addBernsteinScalar", () => {
  test("elevates both operands to the higher degree before adding", () => {
    // t + 2 = [0, 1/2, 1] + [2, 2, 2].
    assert.deepEqual(addBernsteinScalar([0, 1], [1, 1, 1], 2), [2, 2.5, 3]);
  });

  test("adds once by default and subtracts with a negative factor", () => {
    assert.deepEqual(addBernsteinScalar([1, 2], [3, 5]), [4, 7]);
    assert.deepEqual(addBernsteinScalar([1, 2], [3, 5], -1), [-2, -3]);
  });
});
