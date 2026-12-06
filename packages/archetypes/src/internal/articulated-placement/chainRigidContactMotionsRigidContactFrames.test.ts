import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { applyRigidContactMotionRigidContactFrames } from "./applyRigidContactMotionRigidContactFrames";
import { chainRigidContactMotionsRigidContactFrames } from "./chainRigidContactMotionsRigidContactFrames";

/** Compares vectors within ten binary64 ulps of unit-scale work. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

/** A quarter turn about +Y: local +X to -Z, local +Z to +X. */
const QUARTER_Y: IAutoMovieTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

test("applies the earlier motion first, matching the two in turn", (): void => {
  const before: AutoMovieArchetypeFrame.IMotion = { rotation: QUARTER_Y, translation: { x: 1, y: 0, z: 0 } };
  const after: AutoMovieArchetypeFrame.IMotion = {
    rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    translation: { x: 0, y: 0, z: 2 },
  };
  const frame: IAutoMovieTransform = {
    translation: { x: 0.5, y: -1, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const chained: IAutoMovieTransform = applyRigidContactMotionRigidContactFrames(
    chainRigidContactMotionsRigidContactFrames(after, before),
    frame,
  );
  const stepped: IAutoMovieTransform = applyRigidContactMotionRigidContactFrames(
    after,
    applyRigidContactMotionRigidContactFrames(before, frame),
  );
  near(chained.translation, stepped.translation);
  const dot: number =
    chained.rotation.x * stepped.rotation.x +
    chained.rotation.y * stepped.rotation.y +
    chained.rotation.z * stepped.rotation.z +
    chained.rotation.w * stepped.rotation.w;
  assert.ok(Math.abs(Math.abs(dot) - 1) <= 1e-12);
});
