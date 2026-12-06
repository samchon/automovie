import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyRigidContactMotionRigidContactFrames } from "./applyRigidContactMotionRigidContactFrames";

/** Compares vectors within ten binary64 ulps of unit-scale work. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/** A quarter turn about +Y: local +X to -Z, local +Z to +X. */
const QUARTER_Y: IAutoMovieTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

test("turns the frame's origin and orientation by the motion and keeps its scale", (): void => {
  const moved: IAutoMovieTransform = applyRigidContactMotionRigidContactFrames(
    { rotation: QUARTER_Y, translation: { x: 0, y: 1, z: 0 } },
    {
      translation: { x: 2, y: 0, z: 0 },
      rotation: QUARTER_Y,
      scale: { x: 2, y: 3, z: 4 },
    },
  );
  // (2, 0, 0) turned a quarter about +Y is (0, 0, -2); then lifted by one.
  near(moved.translation, { x: 0, y: 1, z: -2 });
  // Two quarter turns about +Y make a half turn: (0, 1, 0, 0) up to sign.
  assert.ok(Math.abs(Math.abs(moved.rotation.y) - 1) <= 1e-12);
  assert.ok(Math.hypot(moved.rotation.x, moved.rotation.z, moved.rotation.w) <= 1e-12);
  assert.deepEqual(moved.scale, { x: 2, y: 3, z: 4 });
});
