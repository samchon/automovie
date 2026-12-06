import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFlightPushArms } from "./prepareHumanFlightPushArms";

test("preserves all axes except the staged takeoff flexion", () => {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    leftUpperArm: [10, 4, -9],
    leftLowerArm: [8, -2, 5],
    hips: [7, 2, 3],
  };
  const swing = prepareHumanFlightPushArms(joints, true);
  const middle = swing(0.5);
  const arrival = swing(1);

  assert.deepEqual(middle.leftUpperArm, [35, 4, -9]);
  assert.deepEqual(middle.leftLowerArm, [20, -2, 5]);
  assert.deepEqual(arrival.rightUpperArm, [60, 0, 0]);
  assert.deepEqual(arrival.rightLowerArm, [32, 0, 0]);
  assert.deepEqual(arrival.hips, [7, 2, 3]);
  assert.deepEqual(joints.leftUpperArm, [10, 4, -9]);
});

test("holds the exact entered arm shape when a swing is disabled", () => {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    leftUpperArm: [10, 4, -9],
  };

  assert.strictEqual(prepareHumanFlightPushArms(joints, false)(0.5), joints);
});
