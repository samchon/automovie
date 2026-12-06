import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { direct } from "./direct";

function posture(): IAutoMovieMotionHumanPosture {
  return { root: { x: 0, y: 2, z: 0 }, yaw: 0, pitch: 80, roll: 0, joints: { spine: [10, 0, 0] }, limbs: {} };
}

test("keeps a shape of direct joint angles with no rotation as it is", () => {
  const shape: IAutoMovieMotionHumanPosture = posture();
  assert.equal(direct(shape), shape);
  const emptyGoals: IAutoMovieMotionHumanPosture = { ...posture(), limbs: { leftArm: undefined }, digits: {} };
  assert.equal(direct(emptyGoals), emptyGoals);
});

function refused(error: unknown): boolean {
  return (
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "reach" &&
    error.axis === "shape" &&
    error.value === "goal"
  );
}

test("refuses a shape keyed by a limb or digit goal", () => {
  assert.throws(
    () => direct({ ...posture(), limbs: { leftArm: { point: { x: 0, y: 2, z: 0.5 }, bend: { x: 0, y: -1, z: 0 } } } }),
    refused,
  );
  assert.throws(
    () => direct({ ...posture(), digits: { leftIndex: { point: { x: 0, y: 2, z: 0.5 }, surface: "tip" } } }),
    refused,
  );
});
