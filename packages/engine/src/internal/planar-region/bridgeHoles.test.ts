import type { IAutoMovieProfilePoint, IAutoMovieRegionRing } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bridgeHoles } from "./bridgeHoles";

const points: IAutoMovieProfilePoint[] = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
  { x: 4, y: 4 },
  { x: 4, y: 6 },
  { x: 6, y: 6 },
  { x: 6, y: 4 },
];

describe("bridgeHoles", () => {
  test("returns the outer ring alone when there is no hole", () => {
    assert.deepEqual(bridgeHoles(points.slice(0, 4), [{ start: 0, count: 4 }]), [0, 1, 2, 3]);
  });

  test("splices each hole in along a bridge travelled both ways", () => {
    const rings: IAutoMovieRegionRing[] = [
      { start: 0, count: 4 },
      { start: 4, count: 4 },
    ];
    // The first clear bridge runs from outer corner 0 to hole corner 4, then
    // the hole is walked from 4 and the bridge is travelled back to 0.
    assert.deepEqual(bridgeHoles(points, rings), [0, 4, 5, 6, 7, 4, 0, 1, 2, 3]);
  });
});
