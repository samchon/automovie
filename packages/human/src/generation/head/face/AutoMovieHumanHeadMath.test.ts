import { nclose } from "@automovie/config";
import type { IAutoMovieHumanHeadJet } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanHeadMath } from "./AutoMovieHumanHeadMath";

/** Central first and second differences of `f` at `x`. */
function differences(f: (x: number) => number, x: number, h: number): [number, number] {
  return [(f(x + h) - f(x - h)) / (2 * h), (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)];
}

/**
 * The convex gauge of an ellipsoid with semi-axes `axes` and centre `centre`,
 * read along the ray from `origin` in `direction`.
 */
function ellipsoid(
  centre: readonly number[],
  axes: readonly number[],
  origin: readonly number[],
  direction: readonly number[],
): (r: number) => number {
  return (r: number): number =>
    Math.hypot(...[0, 1, 2].map((k: number): number => (origin[k]! + r * direction[k]! - centre[k]!) / axes[k]!));
}

/**
 * The head's shared mathematics.
 *
 * Scenarios:
 *
 * 1. The ray march returns the far crossing of a convex body whether the ray
 *    starts inside it, with a crossing beyond its reach, or outside it, and
 *    nothing for a ray that misses it.
 * 2. The crown share lies on its ellipse over the centre, meets the parabola
 *    under it with equal value, slope and curvature, and stops at its floor.
 * 3. The cubic smooth maximum and minimum bound the plain ones, mirror each
 *    other and meet the plain ones C2 at the edges of their width.
 * 4. The rounded intersection of two planes is the exact distance to the
 *    planes and to the rounding arc.
 * 5. A joined contour piece takes each owner's jet at its end.
 */
describe("AutoMovieHumanHeadMath", (): void => {
  test("finds the far crossing of a convex body along a ray", (): void => {
    const centre: number[] = [10, -4, 3];
    const axes: number[] = [30, 18, 12];
    const direction: number[] = [0.6, 0.48, 0.64];
    // The quadratic's roots along the ray, solved independently of the march.
    const roots = (origin: readonly number[]): number[] => {
      const q = [0, 1, 2].map((k: number): [number, number] => [
        direction[k]! / axes[k]!,
        (origin[k]! - centre[k]!) / axes[k]!,
      ]);
      const A: number = q.reduce((s, [d]) => s + d * d, 0);
      const B: number = q.reduce((s, [d, o]) => s + 2 * d * o, 0);
      const C: number = q.reduce((s, [, o]) => s + o * o, 0) - 1;
      const root: number = Math.sqrt(B * B - 4 * A * C);
      return [(-B - root) / (2 * A), (-B + root) / (2 * A)];
    };
    const inside: number[] = [12, -2, 5];
    const behind: number[] = [-40, -44, -36];
    // An inside start extends its bracket past a short reach; an outside start
    // searches the reach for the body's nearest approach.
    for (const [origin, reach] of [[inside, 60], [inside, 5], [behind, 200]] as const) {
      const far: number = roots(origin)[1]!;
      const found: number = AutoMovieHumanHeadMath.outermost(ellipsoid(centre, axes, origin, direction), reach);
      assert.ok(nclose(found, far, 1e-8), `${found} against ${far}`);
      assert.ok(ellipsoid(centre, axes, origin, direction)(found) <= 1);
    }
    const missing: number[] = [100, -4, 3];
    assert.equal(AutoMovieHumanHeadMath.outermost(ellipsoid(centre, axes, missing, [0, 0, 1]), 100), 0);
  });

  test("shares a vault on its ellipse, continues it C2 under the centre and holds the floor", (): void => {
    const [centre, top] = [40, 25];
    for (const y of [40, 50, 61, 65]) {
      const u: number = (y - centre) / top;
      const s: number = AutoMovieHumanHeadMath.crownShare(y, centre, top);
      assert.ok(nclose(s * s + u * u, 1, 1e-12));
    }
    const share = (y: number): number => AutoMovieHumanHeadMath.crownShare(y, centre, top);
    const h: number = 1e-3;
    const [slopeAbove, bendAbove] = differences(share, centre + 2 * h, h);
    const [slopeBelow, bendBelow] = differences(share, centre - 2 * h, h);
    assert.ok(nclose(slopeAbove, slopeBelow, 1e-5));
    assert.ok(nclose(bendAbove, bendBelow, 1e-5));
    assert.ok(nclose(bendBelow, -1 / (top * top), 1e-8));
    assert.equal(AutoMovieHumanHeadMath.crownShare(centre - 3 * top, centre, top, 0.2), 0.2);
  });

  test("smooths the maximum and minimum C2 within their width", (): void => {
    const width: number = 4;
    for (const [a, b] of [[1, 1], [2, 0.5], [-3, 3], [7, 0]]) {
      const hi: number = AutoMovieHumanHeadMath.softMax(a, b, width);
      const lo: number = AutoMovieHumanHeadMath.softMin(a, b, width);
      assert.ok(hi >= Math.max(a, b) && hi <= Math.max(a, b) + width / 6);
      assert.ok(nclose(lo, -AutoMovieHumanHeadMath.softMax(-a, -b, width), 1e-12));
      assert.equal(hi, AutoMovieHumanHeadMath.softMax(b, a, width));
      if (Math.abs(a - b) >= width) assert.equal(hi, Math.max(a, b));
    }
    const blend = (a: number): number => AutoMovieHumanHeadMath.softMax(a, 0, width);
    const h: number = 1e-3;
    const [slopeIn, bendIn] = differences(blend, width - 2 * h, h);
    const [slopeOut, bendOut] = differences(blend, width + 2 * h, h);
    assert.ok(nclose(slopeIn, slopeOut, 1e-5));
    assert.ok(nclose(bendIn, bendOut, 1e-2));
  });

  test("rounds the edge of two planes at the exact distance", (): void => {
    const r: number = 3;
    // Regions x <= 0 and y <= 0; the rounding arc is centred at (-r, -r).
    const cases: [number, number, number][] = [
      [5, -10, 5],
      [-10, 2, 2],
      [-7, -5, -5],
      [4, 4, Math.hypot(4 + r, 4 + r) - r],
      [-1, -1, Math.hypot(r - 1, r - 1) - r],
    ];
    for (const [x, y, expected] of cases)
      assert.ok(nclose(AutoMovieHumanHeadMath.rounded(x, y, r), expected, 1e-12));
  });

  test("joins a contour piece to each owner's jet", (): void => {
    const lo: IAutoMovieHumanHeadJet = { value: 12, slope: -0.4, curvature: 0.05 };
    const hi: IAutoMovieHumanHeadJet = AutoMovieHumanHeadMath.flat(20);
    const [a, b] = [5, 35];
    const piece = (y: number): number => AutoMovieHumanHeadMath.joined(lo, hi, a, b, y);
    const h: number = 1e-3;
    for (const [end, jet, side] of [[a, lo, 1], [b, hi, -1]] as const) {
      assert.ok(nclose(piece(end), jet.value, 1e-12));
      const [slope, bend] = differences(piece, end + side * 2 * h, h);
      assert.ok(nclose(slope, jet.slope + side * 2 * h * jet.curvature, 1e-5));
      assert.ok(nclose(bend, jet.curvature, 1e-4));
    }
    assert.equal(piece(a - 10), lo.value);
    assert.equal(piece(b + 10), hi.value);
  });
});
