import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { toMotionKeyFraction } from "./toMotionKeyFraction";

describe("toMotionKeyFraction", () => {
  test("converts dyadic values exactly", () => {
    assert.deepEqual(toMotionKeyFraction(0.75), { numerator: 3n, denominator: 4n });
    assert.deepEqual(toMotionKeyFraction(-0.75), { numerator: -3n, denominator: 4n });
    assert.deepEqual(toMotionKeyFraction(2 ** 60), {
      numerator: 2n ** 60n,
      denominator: 1n,
    });
  });

  test("converts the smallest subnormal and zero", () => {
    assert.deepEqual(toMotionKeyFraction(Number.MIN_VALUE), {
      numerator: 1n,
      denominator: 2n ** 1074n,
    });
    assert.deepEqual(toMotionKeyFraction(0), { numerator: 0n, denominator: 1n });
  });

  test("converts 0.1 to its binary64 value, not one tenth", () => {
    // 0.1 = 0x1999999999999a * 2^-56.
    assert.deepEqual(toMotionKeyFraction(0.1), {
      numerator: 0xccccccccccccdn,
      denominator: 2n ** 55n,
    });
  });
});
