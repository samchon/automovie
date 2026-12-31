import type { IAutoMovieImplicitRegion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureImplicitRegion } from "./measureImplicitRegion";

const RADIUS: number = 0.05;

/** One centre at the origin gives `r (r^2 + 3 b . u)`, which is zero on the sphere about `-1.5 b` through the origin. */
const SPHERE: IAutoMovieImplicitRegion = {
  centres: [0, 0, 0], alphas: [1], betas: [0, 0, -RADIUS / 1.5], radius: 2 * RADIUS,
  bounds: [-RADIUS, -RADIUS, 0, RADIUS, RADIUS, 2 * RADIUS],
};

test("the greatest distance from a sphere is that of the farthest listed vertex, inside and outside", (): void => {
  const beside = (polar: number, away: number): number[] => [
    (RADIUS + away) * Math.sin(polar), 0, RADIUS + (RADIUS + away) * Math.cos(polar),
  ];
  const positions: number[] = [
    ...beside(0, 1e-3), ...beside(1, -1e-3), ...beside(2, 5e-4), ...beside(1.5, 0), ...beside(0.5, 4e-3),
  ];
  for (const [vertices, distance] of [[[0], 1e-3], [[1], 1e-3], [[2, 3], 5e-4], [[3, 0, 2], 1e-3]] as const) {
    const measured: number = measureImplicitRegion(SPHERE, positions, vertices);
    // A walk down a slope that leans by an angle of the order of distance / radius is longer by its square.
    assert.ok(measured >= distance * (1 - 1e-9) && measured <= distance * 1.01, `${measured} against ${distance}`);
  }
  assert.ok(measureImplicitRegion(SPHERE, positions, [3]) <= 1e-6 * SPHERE.radius);
  assert.equal(measureImplicitRegion(SPHERE, positions, []), 0);
});

test("a field without a zero is at no distance", (): void => {
  // The sum of two cubes of distances is positive everywhere.
  const field: IAutoMovieImplicitRegion = {
    ...SPHERE, centres: [-RADIUS, 0, 0, RADIUS, 0, 0], alphas: [1, 1], betas: [0, 0, 0, 0, 0, 0],
  };
  assert.equal(measureImplicitRegion(field, [0.01, 0.02, 0], [0]), Infinity);
  assert.equal(measureImplicitRegion(field, [0, 0, 0], [0]), Infinity);
});
