import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { rootsViewSinPolynomial } from "./rootsViewSinPolynomial";

describe("rootsViewSinPolynomial", () => {
  test("finds where a sine crosses a constant", () => {
    // sin(pi t) = 1/2 at t = 1/6 and 5/6.
    const result: IAutoMovieResult<number[], IAutoMovieGeometryError, null> = rootsViewSinPolynomial(
      [-0.5],
      0,
      Math.PI,
      1,
    );
    assert.ok(result.success);
    if (!result.success) return;
    assert.equal(result.value.length, 2);
    assert.ok(Math.abs(result.value[0]! - 1 / 6) <= 1e-12);
    assert.ok(Math.abs(result.value[1]! - 5 / 6) <= 1e-12);
  });

  test("keeps only roots inside the requested subinterval", () => {
    const result: IAutoMovieResult<number[], IAutoMovieGeometryError, null> = rootsViewSinPolynomial(
      [-0.5],
      0,
      Math.PI,
      1,
      [0.5, 1],
    );
    assert.ok(result.success && result.value.length === 1);
  });

  test("falls back to the polynomial roots without a sine", () => {
    const result: IAutoMovieResult<number[], IAutoMovieGeometryError, null> = rootsViewSinPolynomial(
      [-0.25, 1],
      0,
      1,
      0,
    );
    assert.deepEqual(result, { success: true, value: [0.25] });
  });

  test("finds every crossing of several turns, in either turning direction", () => {
    // sin(5 pi t - pi / 2) = 0 at t = 0.1, 0.3, 0.5, 0.7 and 0.9.
    for (const sign of [1, -1]) {
      const result: IAutoMovieResult<number[], IAutoMovieGeometryError, null> = rootsViewSinPolynomial(
        [0],
        (-sign * Math.PI) / 2,
        sign * 5 * Math.PI,
        1,
      );
      assert.ok(result.success);
      assert.equal(result.value.length, 5);
      for (const [k, root] of result.value.entries())
        assert.ok(Math.abs(root - (0.1 + 0.2 * k)) <= 1e-12);
    }
  });
  test("adds a sine of a standing angle to the polynomial", () => {
    assert.deepEqual(rootsViewSinPolynomial([-0.75, 1], Math.PI / 2, 0, 0.5), { success: true, value: [0.25] });
  });
  test("solves a polynomial of degree five beside the sine", () => {
    // t^5 + sin(pi t) = 1/32 + 1 at t = 1/2.
    const result: IAutoMovieResult<number[], IAutoMovieGeometryError, null> = rootsViewSinPolynomial(
      [-1 - 1 / 32, 0, 0, 0, 0, 1],
      0,
      Math.PI,
      1,
    );
    assert.ok(result.success);
    assert.ok(result.value.some((root: number): boolean => Math.abs(root - 0.5) <= 1e-12));
  });
  test("refuses an angle whose spacing hides the zeros of its sine", () => {
    for (const [offset, span] of [[1e17, 1], [0, 1e17], [-1e17, -1]] as const)
      assert.equal(rootsViewSinPolynomial([0], offset, span, 1).success, false);
    // Without a turning angle the sine is one number.
    assert.equal(rootsViewSinPolynomial([0, 1], 1e17, 0, 1).success, true);
  });
  test("finds where a sine crosses its second harmonic, in either turning direction", () => {
    // sin a - sin 2a = sin a (1 - 2 cos a) vanishes between 0 and pi at pi / 3 alone.
    for (const sign of [1, -1]) {
      const result = rootsViewSinPolynomial([0], 0, sign * Math.PI, 1, [0, 1], -1);
      assert.ok(result.success);
      assert.equal(result.value.length, 1);
      assert.ok(Math.abs(result.value[0]! - 1 / 3) <= 1e-6);
    }
    // sin 2 pi t alone, and with both sines at the standing angle pi / 4: t - 3/4 + 1/2.
    const alone = rootsViewSinPolynomial([0], 0, Math.PI, 0, [0, 1], 1);
    assert.ok(alone.success);
    assert.equal(alone.value.length, 1);
    assert.ok(Math.abs(alone.value[0]! - 0.5) <= 1e-6);
    const standing = rootsViewSinPolynomial([-0.75, 1], Math.PI / 4, 0, 0, [0, 1], 0.5);
    assert.ok(standing.success);
    assert.equal(standing.value.length, 1);
    assert.ok(Math.abs(standing.value[0]! - 0.25) <= 1e-12);
  });
  test("finds every root of a polynomial beside both sines", () => {
    const cases: readonly (readonly [readonly number[], number, number, number, number])[] = [
      [[-0.3, 0.2], 0.4, 7, 1, 0.5],
      [[-0.3, 0.2], 0.4, 7, 0.5, 1],
      [[0.1, -0.7, 0.9], -2, -11, -0.6, 0.9],
      [[0.25, 0, -1, 0.5], 3, 20, 1, -0.3],
      [[0.2], 1, 9, 2, 1],
    ];
    for (const [coefficients, offset, span, amplitude, second] of cases) {
      const at = (t: number): number =>
        coefficients.reduceRight((sum: number, one: number): number => sum * t + one, 0) +
        amplitude * Math.sin(offset + span * t) +
        second * Math.sin(2 * (offset + span * t));
      // Between two of the 20,001 places the angles turn by at most 0.002, far less than the roots lie apart.
      const expected: number[] = [];
      for (let k: number = 0; k < 20000; ++k) {
        let low: number = k / 20000;
        let high: number = (k + 1) / 20000;
        if (at(low) > 0 === at(high) > 0) continue;
        for (let halving: number = 0; halving < 40; ++halving) {
          const middle: number = (low + high) / 2;
          if (at(middle) > 0 === at(low) > 0) low = middle;
          else high = middle;
        }
        expected.push(low);
      }
      const result = rootsViewSinPolynomial(coefficients, offset, span, amplitude, [0, 1], second);
      assert.ok(result.success);
      assert.ok(expected.length > 1);
      assert.equal(result.value.length, expected.length);
      for (const [k, root] of result.value.entries())
        assert.ok(Math.abs(root - expected[k]!) <= 2e-6, `${root} instead of ${expected[k]}`);
    }
  });
  test("rejects an empty interval or one outside [0, 1]", () => {
    for (const interval of [[0.5, 0.5], [-0.1, 1], [0, 1.1]] as [number, number][])
      assert.equal(
        rootsViewSinPolynomial([1], 0, 1, 1, interval).success,
        false,
      );
  });
});
