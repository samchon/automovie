import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanObstacleEntry } from "./prepareHumanObstacleEntry";

/** A floor point. */
function at(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

/** A wall 0.2 m thick along z = 1, from x −2 to 2, corners clockwise. */
const WALL: readonly IAutoMovieVector3[] = [
  at(-2, 1.1),
  at(2, 1.1),
  at(2, 0.9),
  at(-2, 0.9),
];

test("enters at the near face's share of the path, whichever way the corners turn", () => {
  // From z 0 towards z 3, the near face z 0.9 lies at 0.9 / 3 = 0.3 of the path.
  for (const footprint of [WALL, [...WALL].reverse()]) {
    const entered: number | null = prepareHumanObstacleEntry(footprint)(at(0, 0), 0, 3);
    assert.ok(entered !== null);
    assert.ok(Math.abs(entered - 0.3) <= 1e-12);
  }
});

test("misses beside the footprint, short of it and parallel outside an edge", () => {
  const enters = prepareHumanObstacleEntry(WALL);
  assert.equal(enters(at(3, 0), 0, 3), null);
  // A path that stops at z 0.5 never reaches the face at 0.9.
  assert.equal(enters(at(0, 0), 0, 0.5), null);
  // Running along x at z 0.5 stays on the outer side of the face z 0.9.
  assert.equal(enters(at(-3, 0.5), 6, 0), null);
});

test("enters at once from a start inside", () => {
  assert.equal(prepareHumanObstacleEntry(WALL)(at(0, 1), 0, 3), 0);
});
