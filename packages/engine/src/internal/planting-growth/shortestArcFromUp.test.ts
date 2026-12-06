import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shortestArcFromUp } from "./shortestArcFromUp";

function assertQuaternion(
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
): void {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.equal(actual[key], expected[key], key);
}

test("keeps +y as identity", () => {
  // z = -x = -0, and -0 / 2 stays a signed zero.
  assertQuaternion(shortestArcFromUp({ x: 0, y: 1, z: 0 }), {
    x: 0,
    y: 0,
    z: -0,
    w: 1,
  });
});

test("turns +y onto +x a quarter turn about -z", () => {
  const half: number = 1 / Math.SQRT2;
  assertQuaternion(shortestArcFromUp({ x: 1, y: 0, z: 0 }), {
    x: 0,
    y: 0,
    z: -half,
    w: half,
  });
});

test("states a half turn about +x for the antiparallel direction", () => {
  assertQuaternion(shortestArcFromUp({ x: 0, y: -1, z: 0 }), {
    x: 1,
    y: 0,
    z: 0,
    w: 0,
  });
});
