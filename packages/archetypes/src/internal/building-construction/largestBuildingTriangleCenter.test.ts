import type { IAutoMovieRegionTriangulation } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { largestBuildingTriangleCenter } from "./largestBuildingTriangleCenter";

test("returns the centroid of the largest triangle", (): void => {
  // Split along (0, 0)-(6, 3): areas 9 and 3; the larger centroid is (4, 1).
  const region: IAutoMovieRegionTriangulation = {
    points: [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 3 },
      { x: 0, y: 1 },
    ],
    sourceIndices: [0, 1, 2, 3],
    rings: [{ start: 0, count: 4 }],
    triangles: [0, 2, 3, 0, 1, 2],
    area: 12,
  };
  const center = largestBuildingTriangleCenter(region);
  assert.ok(nclose(center.x, 4, 1e-12) && nclose(center.y, 1, 1e-12), JSON.stringify(center));
});

test("keeps the first triangle among equal areas", (): void => {
  const region: IAutoMovieRegionTriangulation = {
    points: [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 3 },
      { x: 0, y: 3 },
    ],
    sourceIndices: [0, 1, 2, 3],
    rings: [{ start: 0, count: 4 }],
    triangles: [0, 1, 2, 0, 2, 3],
    area: 9,
  };
  const center = largestBuildingTriangleCenter(region);
  assert.ok(nclose(center.x, 2, 1e-12) && nclose(center.y, 1, 1e-12), JSON.stringify(center));
});
