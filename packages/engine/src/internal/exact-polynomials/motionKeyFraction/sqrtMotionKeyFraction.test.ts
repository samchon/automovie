import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sqrtMotionKeyFraction } from "./sqrtMotionKeyFraction";

describe("sqrtMotionKeyFraction", () => {
  test("returns exact roots of perfect squares", () => {
    assert.equal(sqrtMotionKeyFraction({ numerator: 4n, denominator: 1n }, 0), 2);
    assert.equal(sqrtMotionKeyFraction({ numerator: 1n, denominator: 4n }, 0), 0.5);
    assert.equal(
      sqrtMotionKeyFraction({ numerator: 2n ** 2000n, denominator: 1n }, 0),
      2 ** 1000,
    );
    assert.equal(sqrtMotionKeyFraction({ numerator: 0n, denominator: 1n }, 1), 0);
  });

  test("brackets sqrt 2 between adjacent doubles", () => {
    // IEEE 754 square root is correctly rounded, so Math.SQRT2 is the nearest
    // double; the down and up results are one ulp of [1, 2) apart around it.
    const two = { numerator: 2n, denominator: 1n };
    const down: number = sqrtMotionKeyFraction(two, -1);
    const up: number = sqrtMotionKeyFraction(two, 1);
    assert.equal(sqrtMotionKeyFraction(two, 0), Math.SQRT2);
    assert.equal(up - down, 2 ** -52);
    assert.ok(down <= Math.SQRT2 && Math.SQRT2 <= up);
  });

  test("overflows to Infinity except when rounding down", () => {
    const huge = { numerator: 2n ** 2050n, denominator: 1n };
    assert.equal(sqrtMotionKeyFraction(huge, 0), Infinity);
    assert.equal(sqrtMotionKeyFraction(huge, -1), Number.MAX_VALUE);
  });
});
