import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanPolarSection } from "./AutoMovieHumanPolarSection";

/** A 30 by 12 rectangle centred at (5, -2), counter-clockwise. */
const RECT: [number, number][] = [[-10, -8], [20, -8], [20, 4], [-10, 4]];

/**
 * A polar section's measures.
 *
 * Scenarios:
 *
 * 1. Equal radii at uniform angles measure the inscribed regular polygon's
 *    perimeter, and a convex polygon's girth does not depend on where its
 *    samples start.
 * 2. A polygon's centre is its area centroid and its radius that of the circle
 *    of equal area, in either winding.
 * 3. A ray from inside meets the polygon at its far side; a ray from outside
 *    that points away meets nothing.
 */
describe("AutoMovieHumanPolarSection", (): void => {
  test("measures the girth of its sampled radii", (): void => {
    for (const n of [6, 24, 96]) {
      const girth: number = AutoMovieHumanPolarSection.girth(new Array<number>(n).fill(40));
      assert.ok(nclose(girth, 2 * n * 40 * Math.sin(Math.PI / n), 1e-9), `${n}`);
    }
    const radii: number[] = Array.from({ length: 36 }, (_: unknown, j: number): number => 50 + 8 * Math.cos((2 * Math.PI * j) / 36));
    const turned: number[] = [...radii.slice(9), ...radii.slice(0, 9)];
    assert.ok(nclose(AutoMovieHumanPolarSection.girth(turned), AutoMovieHumanPolarSection.girth(radii), 1e-9));
  });

  test("finds a polygon's centroid and equal-area radius", (): void => {
    for (const polygon of [RECT, [...RECT].reverse()]) {
      const { centre, radius } = AutoMovieHumanPolarSection.measure(polygon);
      assert.ok(nclose(centre[0], 5, 1e-12) && nclose(centre[1], -2, 1e-12));
      assert.ok(nclose(radius, Math.sqrt(360 / Math.PI), 1e-12));
    }
    // A right triangle's centroid is the mean of its corners.
    const { centre } = AutoMovieHumanPolarSection.measure([[0, 0], [9, 0], [0, 6]]);
    assert.ok(nclose(centre[0], 3, 1e-12) && nclose(centre[1], 2, 1e-12));
  });

  test("casts a ray to the polygon's edge", (): void => {
    assert.ok(nclose(AutoMovieHumanPolarSection.radius(RECT, [5, -2], 0), 15, 1e-12));
    assert.ok(nclose(AutoMovieHumanPolarSection.radius(RECT, [5, -2], Math.PI / 2), 6, 1e-12));
    assert.ok(nclose(AutoMovieHumanPolarSection.radius(RECT, [5, -2], Math.PI), 15, 1e-12));
    assert.ok(nclose(AutoMovieHumanPolarSection.radius(RECT, [5, -2], Math.atan2(3, 15)), Math.hypot(15, 3), 1e-9));
    assert.equal(AutoMovieHumanPolarSection.radius(RECT, [40, -2], 0), 0);
  });
});
