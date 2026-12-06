import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { multiplyMotionKeyFractions } from "./multiplyMotionKeyFractions";

describe("multiplyMotionKeyFractions", () => {
  test("cancels across the operands", () => {
    // (4/9)(3/8) = 1/6.
    assert.deepEqual(
      multiplyMotionKeyFractions(
        { numerator: 4n, denominator: 9n },
        { numerator: 3n, denominator: 8n },
      ),
      { numerator: 1n, denominator: 6n },
    );
  });

  test("squares one fraction", () => {
    const a = { numerator: -2n, denominator: 3n };
    assert.deepEqual(multiplyMotionKeyFractions(a, a), {
      numerator: 4n,
      denominator: 9n,
    });
  });

  test("returns zero for a zero factor", () => {
    assert.deepEqual(
      multiplyMotionKeyFractions(
        { numerator: 0n, denominator: 1n },
        { numerator: 3n, denominator: 8n },
      ),
      { numerator: 0n, denominator: 1n },
    );
  });
});
