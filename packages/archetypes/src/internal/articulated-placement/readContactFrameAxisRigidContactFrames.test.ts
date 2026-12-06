import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readContactFrameAxisRigidContactFrames } from "./readContactFrameAxisRigidContactFrames";

/** Compares vectors within ten binary64 ulps of unit-scale work. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/** A quarter turn about +Y: local +X to -Z, local +Z to +X. */
const QUARTER_Y: IAutoMovieTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

test("reads each local axis in the parent after a quarter turn about +Y", (): void => {
  const frame: IAutoMovieTransform = {
    translation: { x: 5, y: 5, z: 5 },
    rotation: QUARTER_Y,
    scale: { x: 3, y: 3, z: 3 },
  };
  // A right-handed +90 degree turn about +Y: x to -z, y fixed, z to +x; translation and scale do not enter.
  near(readContactFrameAxisRigidContactFrames(frame, "x"), { x: 0, y: 0, z: -1 });
  near(readContactFrameAxisRigidContactFrames(frame, "y"), { x: 0, y: 1, z: 0 });
  near(readContactFrameAxisRigidContactFrames(frame, "z"), { x: 1, y: 0, z: 0 });
});
