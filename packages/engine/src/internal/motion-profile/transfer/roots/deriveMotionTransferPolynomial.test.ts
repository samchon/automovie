import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { deriveMotionTransferPolynomial } from "./deriveMotionTransferPolynomial";

describe("deriveMotionTransferPolynomial", () => {
  test("differentiates x^3 - 6 x^2 + 11 x - 6 to 3 x^2 - 12 x + 11", () => {
    assert.deepEqual(deriveMotionTransferPolynomial([1, -6, 11, -6]), [3, -12, 11]);
  });

  test("differentiates a constant to the empty polynomial", () => {
    assert.deepEqual(deriveMotionTransferPolynomial([5]), []);
  });
});
