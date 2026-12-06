import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAbout } from "./prepareAbout";

const X = { x: 1, y: 0, z: 0 };

function turn(degrees: number, axis: { x: number; y: number; z: number }): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: axis.x * Math.sin(half), y: axis.y * Math.sin(half), z: axis.z * Math.sin(half), w: Math.cos(half) };
}

test("reads every turn as none without an axis", (): void => {
  assert.equal(prepareAbout(undefined)(turn(40, X)), 0);
});

test("signs a turn by the axis, whichever hemisphere the quaternion lies in", (): void => {
  const about = prepareAbout(X);
  assert.ok(Math.abs(about(turn(30, X)) - 30) < 1e-12);
  assert.ok(Math.abs(about(turn(-30, X)) + 30) < 1e-12);
  const q: IAutoMovieQuaternion = turn(30, X);
  assert.ok(Math.abs(about({ x: -2 * q.x, y: -2 * q.y, z: -2 * q.z, w: -2 * q.w }) - 30) < 1e-12);
  // The shortest arc: 300° about +X is 60° about -X.
  assert.ok(Math.abs(about(turn(300, X)) + 60) < 1e-9);
});

test("reads the component of the turn's axis along the rig axis, and rest as none", (): void => {
  const about = prepareAbout(X);
  assert.ok(Math.abs(about(turn(50, { x: 0, y: 1, z: 0 }))) < 1e-12);
  const tilted = { x: Math.cos(Math.PI / 3), y: Math.sin(Math.PI / 3), z: 0 };
  assert.ok(Math.abs(about(turn(40, tilted)) - 20) < 1e-12);
  assert.equal(about({ x: 1e-12, y: 0, z: 0, w: 1 }), 0);
});
