import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { applyRigidContactMotionRigidContactFrames } from "./applyRigidContactMotionRigidContactFrames";
import { turnAboutContactLineRigidContactFrames } from "./turnAboutContactLineRigidContactFrames";

/** Compares vectors within ten binary64 ulps of unit-scale work. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function place(motion: AutoMovieArchetypeFrame.IMotion, point: IAutoMovieVector3): IAutoMovieVector3 {
  return applyRigidContactMotionRigidContactFrames(motion, {
    translation: point,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  }).translation;
}

test("turns points about an off-origin line and leaves the line fixed", (): void => {
  const turn: AutoMovieArchetypeFrame.IMotion = turnAboutContactLineRigidContactFrames(
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    90,
  );
  // The origin is one unit to the line's -X; a +90 degree turn about +Z carries it to the line's -Y.
  near(turn.translation, { x: 1, y: -1, z: 0 });
  near(place(turn, { x: 2, y: 0, z: 0 }), { x: 1, y: 1, z: 0 });
  near(place(turn, { x: 1, y: 0, z: 7 }), { x: 1, y: 0, z: 7 });
  near(place(turnAboutContactLineRigidContactFrames({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, 360), { x: 3, y: 4, z: 5 }), {
    x: 3,
    y: 4,
    z: 5,
  });
});
