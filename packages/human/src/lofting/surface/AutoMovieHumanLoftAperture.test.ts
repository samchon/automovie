import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftAperture } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanLoftAperture } from "./AutoMovieHumanLoftAperture";

type V = AutoMovieVector3Tuple;

const dot = (a: readonly number[], b: readonly number[]): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/**
 * A bean-shaped margin facing +z at depth 30: a second harmonic dents the
 * ellipse so the outline is not convex.
 */
const APERTURE: IAutoMovieHumanLoftAperture = {
  name: "probe",
  order: 2,
  coefficients: [
    ...[5, 20, 0, 0, 0],
    ...[100, 0, 9, -3, 0],
    ...[30, 0, 0, 0.5, 0],
  ],
  forward: [0, 0, 1],
  depth: 4,
};

/** Distance from (u, v) to the closed polyline and whether it lies inside by the even-odd rule. */
function brute(points: readonly (readonly [number, number])[], u: number, v: number): [number, boolean] {
  let best: number = Infinity;
  let odd: boolean = false;
  for (let i: number = 0, j: number = points.length - 1; i < points.length; j = i++) {
    const [a, c] = [points[j]!, points[i]!];
    const [du, dv] = [c[0] - a[0], c[1] - a[1]];
    const w: number = Math.min(1, Math.max(0, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv)));
    best = Math.min(best, Math.hypot(a[0] + w * du - u, a[1] + w * dv - v));
    if (a[1] > v !== c[1] > v && u < ((c[0] - a[0]) * (v - a[1])) / (c[1] - a[1]) + a[0]) odd = !odd;
  }
  return [best, odd];
}

/**
 * An opening bounded by a closed margin, read along its forward axis.
 *
 * Scenarios:
 *
 * 1. The margin is its Fourier series, its range is its height span, and its
 *    outline projects it on an orthonormal plane across the forward axis.
 * 2. The signed distance equals a full scan of the projected margin, negative
 *    inside it, and is infinite outside the depth window or beyond the reach.
 * 3. A point snapped onto the margin keeps its depth and lies on the outline.
 */
describe("AutoMovieHumanLoftAperture", (): void => {
  test("evaluates and projects its margin", (): void => {
    const t: number = 0.9;
    const expected: number[] = [5 + 20 * Math.cos(t), 100 + 9 * Math.sin(t) - 3 * Math.cos(2 * t), 30 + 0.5 * Math.cos(2 * t)];
    AutoMovieHumanLoftAperture.evaluate(APERTURE, t).forEach((v: number, k: number): void => assert.ok(nclose(v, expected[k]!, 1e-12)));
    const margin: V[] = AutoMovieHumanLoftAperture.polyline(APERTURE);
    const [lo, hi] = AutoMovieHumanLoftAperture.range(margin);
    assert.ok(Math.min(...margin.map((p: V): number => p[1])) === lo && Math.max(...margin.map((p: V): number => p[1])) === hi);
    const outline = AutoMovieHumanLoftAperture.outline(APERTURE, margin);
    for (const [a, b] of [[outline.lateral, outline.up], [outline.lateral, outline.forward], [outline.up, outline.forward]] as const)
      assert.ok(nclose(dot(a, b), 0, 1e-12));
    assert.ok(nclose(dot(outline.lateral, outline.lateral), 1, 1e-12) && nclose(dot(outline.up, outline.up), 1, 1e-12));
    assert.deepEqual(outline.window, [29.5 - 4, 30.5 + 4]);
  });

  test("measures signed distance as a full scan would", (): void => {
    const margin: V[] = AutoMovieHumanLoftAperture.polyline(APERTURE);
    const outline = AutoMovieHumanLoftAperture.outline(APERTURE, margin);
    let inside: number = 0;
    for (let i: number = 0; i <= 16; i++)
      for (let j: number = 0; j <= 16; j++) {
        const p: V = [-25 + (60 * i) / 16, 80 + (40 * j) / 16, 31];
        const [u, v] = [dot(p, outline.lateral), dot(p, outline.up)];
        const [distance, odd] = brute(outline.points, u, v);
        const signed: number = AutoMovieHumanLoftAperture.signed(outline, p, 50);
        assert.ok(nclose(signed, odd ? -distance : distance, 1e-12), `${p}`);
        if (odd) inside++;
      }
    assert.ok(inside > 0);
    assert.ok(AutoMovieHumanLoftAperture.signed(outline, [5, 100, 31], 50) < 0);
    assert.equal(AutoMovieHumanLoftAperture.signed(outline, [5, 100, 20], 50), Infinity);
    assert.equal(AutoMovieHumanLoftAperture.signed(outline, [5, 100, 40], 50), Infinity);
    assert.equal(AutoMovieHumanLoftAperture.signed(outline, [5, 200, 31], 50), Infinity);
  });

  test("snaps a point onto the margin at its own depth", (): void => {
    const margin: V[] = AutoMovieHumanLoftAperture.polyline(APERTURE);
    const outline = AutoMovieHumanLoftAperture.outline(APERTURE, margin);
    for (const p of [[5, 100, 31], [30, 104, 29], [-20, 90, 33]] as V[]) {
      const q: V = AutoMovieHumanLoftAperture.snap(outline, p);
      assert.ok(nclose(dot(q, outline.forward), dot(p, outline.forward), 1e-12));
      assert.ok(Math.abs(AutoMovieHumanLoftAperture.signed(outline, q, 50)) < 1e-9);
    }
  });
});
