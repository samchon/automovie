import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { multiplyBernsteinScalar } from "./multiplyBernsteinScalar";

describe("multiplyBernsteinScalar", () => {
  test("multiplies linear factors into quadratics", () => {
    // t * t = t^2; (1 - t) t = (1/2) B_1^2.
    assert.deepEqual(multiplyBernsteinScalar([0, 1], [0, 1]), [0, 0, 1]);
    assert.deepEqual(multiplyBernsteinScalar([1, 0], [0, 1]), [0, 0.5, 0]);
  });

  test("scales by a constant factor without changing degree", () => {
    assert.deepEqual(multiplyBernsteinScalar([3], [1, 2, 4]), [3, 6, 12]);
  });
});
