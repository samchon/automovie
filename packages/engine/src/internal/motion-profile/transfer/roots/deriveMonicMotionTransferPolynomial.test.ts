import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { deriveMonicMotionTransferPolynomial } from "./deriveMonicMotionTransferPolynomial";

describe("deriveMonicMotionTransferPolynomial", () => {
  test("keeps a monic quartic's derivative monic: (x^4 - 4 x^3 + 2 x - 1)' / 4", () => {
    assert.deepEqual(deriveMonicMotionTransferPolynomial([1, -4, 0, 2, -1]), [1, -3, 0, 0.5]);
  });

  test("leaves the derivative's roots where the plain derivative has them", () => {
    // (x - 1)^2 (x - 4) has its critical points at 1 and 3.
    const derivative: number[] = deriveMonicMotionTransferPolynomial([1, -6, 9, -4]);
    for (const x of [1, 3]) assert.equal(derivative[0]! * x * x + derivative[1]! * x + derivative[2]!, 0);
  });
});
