import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { outlineCentroid } from "./outlineCentroid";

void test("returns the area centroid of a polygon, not the vertex mean", (): void => {
  // An L of a 2x1 bar and a 1x1 block above its left end: areas 2 and 1 with
  // centroids (1, 0.5) and (0.5, 1.5), so the whole is (2.5/3, 2.5/3).
  const shape: IAutoMoviePlanarPoint[] = [
    { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 },
    { x: 1, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 2 },
  ];
  const centroid: IAutoMoviePlanarPoint = outlineCentroid(shape);
  assert.ok(Math.abs(centroid.x - 2.5 / 3) < 1e-12);
  assert.ok(Math.abs(centroid.y - 2.5 / 3) < 1e-12);
});

void test("keeps the centroid under reversed winding", (): void => {
  const centroid: IAutoMoviePlanarPoint = outlineCentroid([
    { x: 0, y: 2 }, { x: 4, y: 2 }, { x: 4, y: 0 }, { x: 0, y: 0 },
  ]);
  assert.deepEqual(centroid, { x: 2, y: 1 });
});

void test("falls back to the vertex mean for a degenerate outline", (): void => {
  assert.deepEqual(
    outlineCentroid([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 6, y: 0 }]),
    { x: 3, y: 0 },
  );
});
