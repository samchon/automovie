import type { IAutoMovieOpeningProfile, IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingOutlinePoints } from "./openingOutlinePoints";

const OUTLINE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
];

void test("keeps a straight-edged outline's corners", (): void => {
  assert.deepEqual(openingOutlinePoints({ outline: OUTLINE } as IAutoMovieOpeningProfile), OUTLINE);
});

void test("samples a bulged edge every pi/16 of its sweep", (): void => {
  // A unit bulge on the bottom edge is a half circle about (1, 0): 16 steps,
  // so 15 interior samples between its corners.
  const points: IAutoMoviePlanarPoint[] = openingOutlinePoints({ outline: OUTLINE, bulges: [1, 0, 0, 0] } as IAutoMovieOpeningProfile);
  assert.equal(points.length, 19);
  assert.equal(points[0], OUTLINE[0]);
  assert.equal(points[16], OUTLINE[1]);
  assert.ok(Math.abs(points[8]!.x - 1) < 1e-12 && Math.abs(points[8]!.y - 1) < 1e-12);
  assert.ok(
    points.slice(1, 16).every((point: IAutoMoviePlanarPoint): boolean => Math.abs(Math.hypot(point.x - 1, point.y) - 1) < 1e-12),
  );
});
