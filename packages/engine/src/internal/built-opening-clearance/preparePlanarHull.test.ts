import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { preparePlanarHull } from "./preparePlanarHull";

const sorted = (points: IAutoMoviePlanarPoint[]): IAutoMoviePlanarPoint[] =>
  [...points].sort((left, right): number => left.x - right.x || left.y - right.y);

void test("projects points to plan and keeps their convex hull", (): void => {
  const hull = preparePlanarHull();
  assert.deepEqual(
    sorted(
      hull([
        { x: 0, y: 5, z: 0 },
        { x: 2, y: 0, z: 0 },
        { x: 2, y: 1, z: 2 },
        { x: 0, y: 9, z: 2 },
        { x: 1, y: 3, z: 1 },
      ]),
    ),
    [
      { x: 0, y: 0 },
      { x: 0, y: 2 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
    ],
  );
});

void test("collapses collinear and stacked points to their plan extremes", (): void => {
  const hull = preparePlanarHull();
  assert.deepEqual(
    sorted(
      hull([
        { x: 1, y: 0, z: 2 },
        { x: 3, y: 0, z: 2 },
        { x: 3, y: 3, z: 2 },
        { x: 2, y: 1, z: 2 },
      ]),
    ),
    [
      { x: 1, y: 2 },
      { x: 3, y: 2 },
    ],
  );
});
