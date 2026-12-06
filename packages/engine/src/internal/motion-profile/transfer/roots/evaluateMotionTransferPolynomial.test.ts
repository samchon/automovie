import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { evaluateMotionTransferPolynomial } from "./evaluateMotionTransferPolynomial";

describe("evaluateMotionTransferPolynomial", () => {
  test("evaluates descending coefficients: 2 x^3 - 3 x + 1 at 2 is 11", () => {
    assert.equal(evaluateMotionTransferPolynomial([2, 0, -3, 1], 2), 11);
  });

  test("vanishes at each root of (x - 1)(x - 2)(x - 3)", () => {
    for (const root of [1, 2, 3]) assert.equal(evaluateMotionTransferPolynomial([1, -6, 11, -6], root), 0);
  });

  test("reads the constant term at zero and zero for no coefficients", () => {
    assert.equal(evaluateMotionTransferPolynomial([4, 5, -7], 0), -7);
    assert.equal(evaluateMotionTransferPolynomial([], 3), 0);
  });
});
