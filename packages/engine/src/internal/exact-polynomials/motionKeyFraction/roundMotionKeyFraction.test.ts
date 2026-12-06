import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "./roundMotionKeyFraction";

describe("roundMotionKeyFraction", () => {
  const third = { numerator: 1n, denominator: 3n };

  test("rounds 1/3 to nearest, up and down", () => {
    // 1/3 = 0x15555555555555.55.. * 2^-54: nearest and down drop the
    // fraction; up adds one unit in the last place.
    const down: number = 0x15555555555555 * 2 ** -54;
    assert.equal(roundMotionKeyFraction(third), down);
    assert.equal(roundMotionKeyFraction(third, -1), down);
    assert.equal(roundMotionKeyFraction(third, 1), down + 2 ** -54);
    assert.equal(roundMotionKeyFraction(third), 1 / 3);
  });

  test("rounds a negative fraction toward the requested side", () => {
    const negative = { numerator: -1n, denominator: 3n };
    const magnitude: number = 0x15555555555555 * 2 ** -54;
    assert.equal(roundMotionKeyFraction(negative, -1), -(magnitude + 2 ** -54));
    assert.equal(roundMotionKeyFraction(negative, 1), -magnitude);
  });

  test("breaks a tie toward the even mantissa", () => {
    // 2^53 + 1 and 2^53 + 3 lie halfway between representable neighbours.
    const twoTo53: bigint = 2n ** 53n;
    assert.equal(
      roundMotionKeyFraction({ numerator: twoTo53 + 1n, denominator: 1n }),
      2 ** 53,
    );
    assert.equal(
      roundMotionKeyFraction({ numerator: twoTo53 + 3n, denominator: 1n }),
      2 ** 53 + 4,
    );
  });

  test("rounds below the subnormal grid", () => {
    // 2^-1075 ties to zero; 3 * 2^-1076 is nearer the smallest subnormal.
    assert.equal(
      roundMotionKeyFraction({ numerator: 1n, denominator: 2n ** 1075n }),
      0,
    );
    assert.equal(
      roundMotionKeyFraction({ numerator: 3n, denominator: 2n ** 1076n }),
      Number.MIN_VALUE,
    );
  });

  test("overflows to Infinity except when rounding down", () => {
    const huge = { numerator: 2n ** 1024n, denominator: 1n };
    assert.equal(roundMotionKeyFraction(huge), Infinity);
    assert.equal(roundMotionKeyFraction(huge, -1), Number.MAX_VALUE);
  });

  test("returns zero for zero", () => {
    assert.equal(roundMotionKeyFraction({ numerator: 0n, denominator: 1n }, 1), 0);
  });
});
