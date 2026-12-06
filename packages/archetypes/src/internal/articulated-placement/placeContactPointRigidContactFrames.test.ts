import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { placeContactPointRigidContactFrames } from "./placeContactPointRigidContactFrames";

/** Compares vectors within ten binary64 ulps of unit-scale work. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/** A quarter turn about +Y: local +X to -Z, local +Z to +X. */
const QUARTER_Y: IAutoMovieTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

test("rotates a local point about the frame origin, then translates it", (): void => {
  const frame: IAutoMovieTransform = {
    translation: { x: 1, y: 2, z: 3 },
    rotation: QUARTER_Y,
    scale: { x: 1, y: 1, z: 1 },
  };
  near(placeContactPointRigidContactFrames(frame, { x: 1, y: 0, z: 0 }), { x: 1, y: 2, z: 2 });
  near(placeContactPointRigidContactFrames(frame, { x: 0, y: 0, z: 2 }), { x: 3, y: 2, z: 3 });
  near(placeContactPointRigidContactFrames(frame, { x: 0, y: 0, z: 0 }), frame.translation);
});
