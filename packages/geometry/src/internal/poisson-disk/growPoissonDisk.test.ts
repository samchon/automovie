import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createRandom } from "../counter-random/createRandom";
import { growPoissonDisk } from "./growPoissonDisk";

/** Fill a rectangle of the given size with points one apart, from its middle. */
function fill(x: number, y: number, seed: string): IAutoMovieVector2[] {
  const random = createRandom(seed);
  let drawn: number = 0;
  const points: IAutoMovieVector2[] = [{ x: x / 2, y: y / 2 }];
  growPoissonDisk({ min: { x: 0, y: 0 }, max: { x, y }, distance: 1, points, draw: () => random.float(drawn++) });
  return points;
}
const nearest = (points: readonly IAutoMovieVector2[], x: number, y: number): number =>
  Math.min(...points.map((point) => Math.hypot(point.x - x, point.y - y)));

test("a filled rectangle keeps the distance and has no room for another point", () => {
  for (const seed of ["0123456789abcdef", "fedcba9876543210", "00000000deadbeef"]) {
    const points: IAutoMovieVector2[] = fill(7, 5, seed);
    for (const [i, { x, y }] of points.entries()) {
      assert.ok(x >= 0 && x <= 7 && y >= 0 && y <= 5);
      assert.ok(nearest(points.slice(0, i).concat({ x: Infinity, y: 0 }), x, y) >= 1);
    }
    // An open place is farther than one from every point. Where none is left but
    // slivers under a thousandth wide, no place lies more than that beyond.
    for (let i: number = 0; i <= 280; ++i)
      for (let j: number = 0; j <= 200; ++j)
        assert.ok(nearest(points, i / 40, j / 40) < 1.001, `${i / 40}, ${j / 40}`);
  }
});

test("a row without depth is filled along its length", () => {
  const points: IAutoMovieVector2[] = fill(20, 0, "0123456789abcdef");
  assert.ok(points.every(({ y }) => y === 0));
  const along: number[] = points.map(({ x }) => x).sort((a, b) => a - b);
  assert.ok(along[0]! < 1.001 && along.at(-1)! > 18.999);
  for (const [i, x] of along.entries()) if (i > 0) assert.ok(x - along[i - 1]! >= 1 && x - along[i - 1]! < 2.002);
});
