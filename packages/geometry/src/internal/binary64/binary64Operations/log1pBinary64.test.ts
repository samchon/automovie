import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { log1pBinary64 } from "./log1pBinary64";
import { logBinary64 } from "./logBinary64";
import { normBinary64 } from "./normBinary64";

describe("log1pBinary64 and normBinary64", (): void => {
  test("log1pBinary64 preserves full precision near zero and matches closed forms across domain boundaries", (): void => {
    // Exact zero preservation including signed zero.
    assert.ok(Object.is(log1pBinary64(0), 0));
    assert.ok(Object.is(log1pBinary64(-0), -0));

    // Tiny arguments below machine epsilon return x directly (1 + x === 1).
    assert.ok(Object.is(log1pBinary64(1e-20), 1e-20));
    assert.ok(Object.is(log1pBinary64(-1e-20), -1e-20));

    // Small arguments where naive log(1 + x) loses digits: compare against Taylor series x - x^2/2 + x^3/3 - x^4/4.
    for (const x of [1e-12, -1e-12, 1e-8, -1e-8, 1e-4, -1e-4]) {
      const series: number = x - (x * x) / 2 + (x * x * x) / 3 - (x * x * x * x) / 4;
      const got: number = log1pBinary64(x);
      assert.ok(
        Math.abs(got - series) <= 4 * Number.EPSILON * Math.abs(series),
        `log1p(${x}): got ${got}, expected ${series}`,
      );
    }

    // Medium and large values agree with logBinary64(1 + x).
    for (const x of [-0.5, 0.5, 1, Math.E - 1, 1e6, 1e100]) {
      const got: number = log1pBinary64(x);
      const ref: number = logBinary64(1 + x);
      assert.ok(Math.abs(got - ref) <= 2 * Number.EPSILON * Math.max(1, Math.abs(ref)));
    }

    // Domain boundaries: -1 -> -Infinity, < -1 -> NaN, Infinity -> Infinity.
    assert.equal(log1pBinary64(-1), -Infinity);
    assert.ok(Number.isNaN(log1pBinary64(-1.5)));
    assert.equal(log1pBinary64(Infinity), Infinity);
    assert.equal(log1pBinary64(Number.MAX_VALUE), logBinary64(Number.MAX_VALUE));
  });

  test("normBinary64 handles empty, small, large and extreme-scale arrays without overflow or underflow", (): void => {
    assert.equal(normBinary64([]), 0);
    assert.equal(normBinary64([-7.5]), 7.5);
    assert.equal(normBinary64([3, 4]), 5);
    assert.equal(normBinary64([2, 3, 6]), 7);
    assert.equal(normBinary64([1, 2, 2, 4]), 5);

    // Length > 4: exact Pythagorean & uniform vectors.
    const ones100: Float64Array = new Float64Array(100).fill(1);
    assert.ok(Math.abs(normBinary64(ones100) - 10) <= 1e-14);
    assert.equal(normBinary64([0, 0, 0, 0, 0, 0]), 0);

    // Extreme scales that would overflow or underflow naive sum-of-squares.
    for (const scale of [1e-200, 1e200]) {
      const vec: readonly number[] = [scale, scale, scale, scale, scale, scale, scale, scale, scale];
      const expected: number = 3 * scale;
      const got: number = normBinary64(vec);
      assert.ok(
        Math.abs(got - expected) <= 4 * Number.EPSILON * expected,
        `scale=${scale}: got ${got}, expected ${expected}`,
      );
    }

    // Overflowing component returns Infinity without NaN.
    assert.equal(normBinary64([1, 2, 3, 4, Infinity, 5]), Infinity);
    assert.equal(normBinary64([1, 2, 3, 4, -Infinity, 5]), Infinity);
  });
});
