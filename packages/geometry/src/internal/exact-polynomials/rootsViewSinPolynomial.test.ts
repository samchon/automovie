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
  test("rejects an empty interval or one outside [0, 1]", () => {
    for (const interval of [[0.5, 0.5], [-0.1, 1], [0, 1.1]] as [number, number][])
      assert.equal(
        rootsViewSinPolynomial([1], 0, 1, 1, interval).success,
        false,
      );
  });
});
