import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanMonotoneCubic } from "./AutoMovieHumanMonotoneCubic";

/** Samples of `f` on `[a, b]`, `n + 1` of them. */
function sampled(f: (x: number) => number, a: number, b: number, n: number): number[] {
  return Array.from({ length: n + 1 }, (_: unknown, i: number): number => f(a + ((b - a) * i) / n));
}

/**
 * The shape-preserving cubic through knots.
 *
 * Scenarios:
 *
 * 1. It passes through its knots, in whatever order they are given, and
 *    holds the end values beyond them.
 * 2. Monotone knots give a monotone curve, even across a step, and a knot
 *    that is a local extremum is not overshot.
 * 3. Knots closer than the merge spacing keep only the first of them.
 */
describe("AutoMovieHumanMonotoneCubic", (): void => {
  test("passes through its knots and holds its ends", (): void => {
    const knots: [number, number][] = [[4, 2], [0, 1], [10, 7], [7, -3], [2, 5]];
    const f = AutoMovieHumanMonotoneCubic.prepareInterpolate(knots);
    for (const [x, y] of knots) assert.ok(nclose(f(x), y, 1e-12));
    assert.equal(f(-5), 1);
    assert.equal(f(30), 7);
    assert.equal(AutoMovieHumanMonotoneCubic.prepareInterpolate([[3, 9]])(100), 9);
  });

  test("keeps the knots' monotonicity and extrema", (): void => {
    // A step: flat, a sudden rise, flat again.
    const step = AutoMovieHumanMonotoneCubic.prepareInterpolate([[0, 0], [1, 0], [1.2, 10], [2, 10.5], [5, 10.6]]);
    const rising: number[] = sampled(step, 0, 5, 500);
    assert.ok(rising.every((y: number, i: number): boolean => i === 0 || y >= rising[i - 1]! - 1e-12));
    assert.ok(rising.every((y: number): boolean => y >= 0 && y <= 10.6));

    // A peak at the middle knot: the curve stays under it on both sides.
    const peak = AutoMovieHumanMonotoneCubic.prepareInterpolate([[0, 1], [1, 3], [2, 8], [2.5, 2], [4, 1]]);
    assert.ok(sampled(peak, 0, 4, 400).every((y: number): boolean => y <= 8 + 1e-12 && y >= 1 - 1e-12));
  });

  test("merges knots closer than the spacing", (): void => {
    const merged = AutoMovieHumanMonotoneCubic.prepareInterpolate([[0, 0], [5, 5], [5.05, 50], [10, 10]], 0.1);
    const clean = AutoMovieHumanMonotoneCubic.prepareInterpolate([[0, 0], [5, 5], [10, 10]]);
    for (const x of [1, 4.9, 5.05, 7.5]) assert.ok(nclose(merged(x), clean(x), 1e-12));
  });
});
