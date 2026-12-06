import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanCarriedCouplingPoseKey } from "./prepareHumanCarriedCouplingPoseKey";

const row = { turn: 30, pitch: 10, legs: [80, 90, 5], arms: [[20, 30, 70], null] } as unknown as IAutoMovieMotionHumanCarried.IRow;
const key = prepareHumanCarriedCouplingPoseKey(row);

test("keys the row's legs symmetrically and its arms by side, the upper arm flexed and abducted and the elbow bent", () => {
  const posture = key();
  assert.deepEqual(posture.joints, {
    leftUpperLeg: [80, 5, 0],
    rightUpperLeg: [80, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [20, 30, 0],
    leftLowerArm: [70, 0, 0],
  });
  assert.deepEqual([posture.yaw, posture.pitch, posture.roll], [30, 10, 0]);
  assert.deepEqual(posture.root, { x: 0, y: 0, z: 0 });
});

test("takes other legs when given", () => {
  assert.deepEqual(key([0, 0, 0]).joints.leftUpperLeg, [0, 0, 0]);
});
