import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITerrainGradePath } from "./ITerrainGradePath";
import { measureTerrainPathGrade } from "./measureTerrainPathGrade";

/** A 10 m straight along +X rising 2 m, with a 1 m landing at its fixed start. */
const PATH: ITerrainGradePath = {
  name: "lane",
  id: "terrain/paths/lane",
  radius: 1,
  shoulder: 1,
  maxSlope: undefined,
  points: [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 2, z: 0 },
  ],
  fixed: [true, false],
  segments: [{ from: { x: 0, y: 0, z: 0 }, to: { x: 10, y: 2, z: 0 }, length: 10, fromLanding: 1, toLanding: 0 }],
};

function grade(point: IAutoMoviePlanarPoint, path: ITerrainGradePath, distance: number, height: number): void {
  const [actualDistance, actualHeight] = measureTerrainPathGrade(point, path);
  assert.ok(Math.abs(actualDistance - distance) <= 1e-12 && Math.abs(actualHeight - height) <= 1e-12, `${actualDistance}, ${actualHeight}`);
}

test("holds the landing level, then rises linearly over the rest of the segment", (): void => {
  grade({ x: 0.5, y: 0 }, PATH, 0, 0);
  // 5.5 m along: 4.5 m into the 9 m rise of 2 m.
  grade({ x: 5.5, y: 3 }, PATH, 3, 1);
  grade({ x: 10, y: 0 }, PATH, 0, 2);
});

test("takes the grade of the nearest of several segments", (): void => {
  const bend: ITerrainGradePath = {
    ...PATH,
    points: [...PATH.points, { x: 10, y: 2, z: 10 }],
    fixed: [true, false, false],
    segments: [
      ...PATH.segments,
      { from: { x: 10, y: 2, z: 0 }, to: { x: 10, y: 2, z: 10 }, length: 10, fromLanding: 0, toLanding: 0 },
    ],
  };
  grade({ x: 9, y: 8 }, bend, 1, 2);
});
