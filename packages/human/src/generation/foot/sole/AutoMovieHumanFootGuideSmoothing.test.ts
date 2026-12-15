import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanFootGuideSmoothing } from "./AutoMovieHumanFootGuideSmoothing";

/** Uneven stations. */
const STATIONS: number[] = Array.from({ length: 14 }, (_: unknown, i: number): number => 3 * i + Math.sin(1.7 * i));

/** A bent guide with deterministic scatter on its knots. */
const KNOTS: number[][] = STATIONS.map((t: number, i: number): number[] => [
  20 * Math.cos(t / 9) + 0.6 * Math.sin(12.9898 * i),
  15 * Math.sin(t / 9) + 0.6 * Math.cos(78.233 * i),
]);

function largest(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): number {
  return Math.max(...a.map((p, i) => Math.hypot(...p.map((v, c) => v - b[i]![c]!))));
}

/**
 * The cubic smoothing spline of a foot guide's knots.
 *
 * Scenarios:
 *
 * 1. Fewer than four knots and knots on a line uniform in their stations come
 *    back as copies: there is no scatter to read.
 * 2. The two end knots stay where they stand, and scatter about a line is
 *    pulled back onto it.
 * 3. The spline moves with a rigid motion and a scaling of the places and
 *    does not change under an affine change of the stations.
 */
describe("AutoMovieHumanFootGuideSmoothing", (): void => {
  test("returns copies where nothing scatters", (): void => {
    const few: number[][] = [[0, 1], [2, 3], [5, 4]];
    const kept: number[][] = AutoMovieHumanFootGuideSmoothing.of([0, 1, 3], few);
    assert.deepEqual(kept, few);
    assert.ok(kept.every((p: number[], i: number): boolean => p !== few[i]));
    const line: number[][] = STATIONS.map((t: number): number[] => [4 + 0.5 * t, -2 - 1.5 * t, 7]);
    const smoothed: number[][] = AutoMovieHumanFootGuideSmoothing.of(STATIONS, line);
    // Rounding leaves the chord residuals near 1e-15 instead of zero; a line
    // is still in the penalty's null space, so it comes back to rounding.
    assert.ok(largest(smoothed, line) < 1e-9);
  });

  test("pins the ends and pulls scatter back onto its line", (): void => {
    const line = (t: number): number[] => [1 + 0.8 * t, 3 - 0.2 * t];
    const scatter: number[][] = STATIONS.map((t: number, i: number): number[] => {
      const off: number = i === 0 || i === STATIONS.length - 1 ? 0 : 0.5 * (i % 2 === 0 ? 1 : -1);
      const [x, y] = line(t);
      return [x! - 0.2 * off, y! + 0.8 * off];
    });
    const smoothed: number[][] = AutoMovieHumanFootGuideSmoothing.of(STATIONS, scatter);
    assert.deepEqual(smoothed[0], scatter[0]);
    assert.deepEqual(smoothed.at(-1), scatter.at(-1));
    const truth: number[][] = STATIONS.map(line);
    assert.ok(largest(smoothed, truth) < 0.1 * largest(scatter, truth));

    const bent: number[][] = AutoMovieHumanFootGuideSmoothing.of(STATIONS, KNOTS);
    assert.deepEqual(bent[0], KNOTS[0]);
    assert.deepEqual(bent.at(-1), KNOTS.at(-1));
  });

  test("follows rigid motions and scalings of the places and changes of the stations", (): void => {
    const base: number[][] = AutoMovieHumanFootGuideSmoothing.of(STATIONS, KNOTS);
    const [c, s, k] = [Math.cos(0.8), Math.sin(0.8), 2.5];
    const move = (p: readonly number[]): number[] => [k * (c * p[0]! - s * p[1]!) + 40, k * (s * p[0]! + c * p[1]!) - 7];
    const moved: number[][] = AutoMovieHumanFootGuideSmoothing.of(STATIONS, KNOTS.map(move));
    assert.ok(largest(moved, base.map(move)) < 1e-9);
    const restationed: number[][] = AutoMovieHumanFootGuideSmoothing.of(
      STATIONS.map((t: number): number => 0.04 * t - 11),
      KNOTS,
    );
    assert.ok(largest(restationed, base) < 1e-9);
    // The scatter is real, so the spline did move the inner knots.
    assert.ok(!nclose(largest(base, KNOTS), 0, 1e-3));
  });
});
