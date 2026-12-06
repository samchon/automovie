import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { turnMotionTrajectoryQuaternion } from "./turnMotionTrajectoryQuaternion";

function close(actual: IAutoMovieQuaternion | null, expected: IAutoMovieQuaternion): void {
  assert.ok(actual !== null);
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-15, `${key}: ${actual[key]}`);
}

describe("turnMotionTrajectoryQuaternion", (): void => {
  test("keeps a null orientation, an absent vector and a zero turn", (): void => {
    const q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    assert.equal(turnMotionTrajectoryQuaternion(null, { x: 1, y: 0, z: 0 }), null);
    assert.equal(turnMotionTrajectoryQuaternion(q, undefined), q);
    assert.equal(turnMotionTrajectoryQuaternion(q, { x: 0, y: 0, z: 0 }), q);
  });

  test("turns the identity by exp(v / 2): a half turn about +Z", (): void => {
    close(turnMotionTrajectoryQuaternion({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 0, z: Math.PI }), {
      x: 0,
      y: 0,
      z: 1,
      w: Math.cos(Math.PI / 2),
    });
  });

  test("composes in the body frame: two quarter turns about Y make a half turn", (): void => {
    const quarter: number = Math.PI / 2;
    const once: IAutoMovieQuaternion | null = turnMotionTrajectoryQuaternion(
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 0, y: quarter, z: 0 },
    );
    close(turnMotionTrajectoryQuaternion(once, { x: 0, y: quarter, z: 0 }), {
      x: 0,
      y: 1,
      z: 0,
      w: 0,
    });
  });
});
