import type { IAutoMovieRegionTriangulation } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingTriangle } from "./buildingTriangle";

const SQUARE: IAutoMovieRegionTriangulation = {
  points: [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ],
  sourceIndices: [0, 1, 2, 3],
  rings: [{ start: 0, count: 4 }],
  triangles: [0, 1, 2, 0, 2, 3],
  area: 4,
};

test("reads the three corners named at a triangle offset", (): void => {
  assert.deepEqual(buildingTriangle(SQUARE, 0), [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
  ]);
  assert.deepEqual(buildingTriangle(SQUARE, 3), [
    { x: 0, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ]);
});
