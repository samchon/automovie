import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { advanceQuadraticInterior } from "./advanceQuadraticInterior";

describe("advanceQuadraticInterior", () => {
  test("carries sub-ulp multiplier steps through a tie and a reversal", () => {
    // At 2^28 the next larger number is 2^-24 away.
    const base = 268435456;
    const quarter = 1 / 67108864;
    const values = Float64Array.of(base);
    const tails = new Float64Array(1);
    const pair = new Float64Array(2);
    for (const [step, high, low] of [
      [1, base, quarter],
      [1, base, 2 * quarter],
      [1, base + 4 * quarter, -quarter],
      [-3, base, 0],
    ] as const) {
      advanceQuadraticInterior(values, Float64Array.of(step), quarter, pair, tails);
      assert.equal(values[0], high);
      assert.equal(tails[0], low);
    }
  });

  test("adds the scaled direction to each entry in place", () => {
    const values: Float64Array = Float64Array.of(1, 2);
    advanceQuadraticInterior(values, Float64Array.of(3, -4), 0.5, new Float64Array(2));
    assert.deepEqual(Array.from(values), [2.5, 0]);
  });

  test("keeps the product's rounding error before storing", () => {
    // (1 + 2^-30)^2 = 1 + 2^-29 + 2^-60 rounds to 1 + 2^-29, so a plain
    // update of −(1 + 2^-29) gives 0; the carried error leaves 2^-60.
    const values: Float64Array = Float64Array.of(-(1 + 2 ** -29));
    advanceQuadraticInterior(values, Float64Array.of(1 + 2 ** -30), 1 + 2 ** -30, new Float64Array(2));
    assert.equal(values[0], 2 ** -60);
  });
});
