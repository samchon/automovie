import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scaleMotionKeyFraction } from "./scaleMotionKeyFraction";

describe("scaleMotionKeyFraction", () => {
  const a = { numerator: 3n, denominator: 4n };

  test("multiplies by an integer with cancellation", () => {
    // (3/4) * 6 = 9/2.
    assert.deepEqual(scaleMotionKeyFraction(a, 6n), {
      numerator: 9n,
      denominator: 2n,
    });
  });

  test("multiplies by a ratio", () => {
    // (3/4) * (2/9) = 1/6.
    assert.deepEqual(scaleMotionKeyFraction(a, 2n, 9n), {
      numerator: 1n,
      denominator: 6n,
    });
  });

  test("keeps or negates the fraction for a unit factor", () => {
    assert.equal(scaleMotionKeyFraction(a, 1n), a);
    assert.deepEqual(scaleMotionKeyFraction(a, -1n), {
      numerator: -3n,
      denominator: 4n,
    });
  });

  test("returns zero for a zero factor", () => {
    assert.deepEqual(scaleMotionKeyFraction(a, 0n), {
      numerator: 0n,
      denominator: 1n,
    });
  });
});
