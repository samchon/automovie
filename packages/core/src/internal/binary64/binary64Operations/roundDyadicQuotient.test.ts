import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { roundDyadicQuotient } from "./roundDyadicQuotient";

const dyadic = (significand: bigint, exponent: number) => ({ significand, exponent });
const ONE = dyadic(1n, 0);

describe("roundDyadicQuotient", () => {
  test("returns exact quotients and rounds an inexact one as the ordinary division does", () => {
    assert.equal(roundDyadicQuotient(dyadic(6n, 0), dyadic(3n, 0)), 2);
    assert.equal(roundDyadicQuotient(dyadic(3n, -2), ONE), 0.75);
    assert.equal(roundDyadicQuotient(ONE, dyadic(3n, 0)), 1 / 3);
    assert.equal(roundDyadicQuotient(dyadic(10n, 0), dyadic(7n, 5)), 10 / 224);
  });

  test("rounds a halfway significand to even", () => {
    const top = 2n ** 53n;
    assert.equal(roundDyadicQuotient(dyadic(top + 1n, 0), ONE), 2 ** 53);
    assert.equal(roundDyadicQuotient(dyadic(top + 3n, 0), ONE), 2 ** 53 + 4);
    // 1 + 2^-53 lies halfway between 1 and 1 + 2^-52, and 1 + 3 * 2^-53
    // halfway between 1 + 2^-52 and 1 + 2^-51.
    assert.equal(roundDyadicQuotient(dyadic(top + 1n, -53), ONE), 1);
    assert.equal(roundDyadicQuotient(dyadic(top + 3n, -53), ONE), 1 + 2 ** -51);
  });

  test("returns zero for a zero numerator at any exponent", () => {
    assert.equal(roundDyadicQuotient(dyadic(0n, 5), ONE), 0);
    assert.equal(roundDyadicQuotient(dyadic(0n, 2000), ONE), 0);
  });

  test("divides a scaled numerator by a scaled denominator", () => {
    assert.equal(roundDyadicQuotient(dyadic(5n, -3), dyadic(7n, 0)), 5 / 7 / 8);
    assert.equal(roundDyadicQuotient(dyadic(2n, -1), dyadic(3n, 0)), 1 / 3);
  });

  test("keeps subnormal results and rounds below the least subnormal", () => {
    assert.equal(roundDyadicQuotient(dyadic(1n, -1074), ONE), Number.MIN_VALUE);
    assert.equal(roundDyadicQuotient(dyadic(5n, -1074), ONE), 5 * Number.MIN_VALUE);
    // Half the least subnormal ties to the even zero; three quarters rounds up.
    assert.equal(roundDyadicQuotient(dyadic(1n, -1075), ONE), 0);
    assert.equal(roundDyadicQuotient(dyadic(3n, -1076), ONE), Number.MIN_VALUE);
    assert.equal(roundDyadicQuotient(dyadic(1n, -1100), ONE), 0);
  });

  test("overflows past the largest binade to infinity", () => {
    assert.equal(roundDyadicQuotient(dyadic(1n, 1023), ONE), 2 ** 1023);
    assert.equal(roundDyadicQuotient(dyadic(1n, 1024), ONE), Infinity);
  });
});
