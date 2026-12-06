import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

import { prepareExerciseKeyBlend } from "./prepareExerciseKeyBlend";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const A: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  roll: 10,
  yaw: -20,
  lift: 0,
  joints: { leftLowerLeg: [0, 0, 0], spine: [10, 0, 0] },
};
const B: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 40,
  roll: -10,
  yaw: 20,
  lift: 0.2,
  joints: { leftLowerLeg: [90, 0, 0], rightLowerLeg: [60, 0, 0] },
};

test("returns each end key's values at weights zero and one", () => {
  const blend = prepareExerciseKeyBlend(A, B);
  const at0 = blend(0);
  assert.deepEqual([at0.pitch, at0.roll, at0.yaw, at0.lift], [0, 10, -20, 0]);
  assert.deepEqual(at0.joints.leftLowerLeg, [0, 0, 0]);
  const at1 = blend(1);
  assert.deepEqual([at1.pitch, at1.roll, at1.yaw, at1.lift], [40, -10, 20, 0.2]);
  assert.deepEqual(at1.joints.leftLowerLeg, [90, 0, 0]);
});

test("blends every scalar and joint linearly, a joint one key omits read as zero", () => {
  const at = prepareExerciseKeyBlend(A, B)(0.25);
  assert.deepEqual([at.pitch, at.roll, at.yaw, at.lift], [10, 5, -10, 0.05]);
  assert.deepEqual(at.joints.leftLowerLeg, [22.5, 0, 0]);
  // B omits the spine and A omits the right knee.
  assert.deepEqual(at.joints.spine, [7.5, 0, 0]);
  assert.deepEqual(at.joints.rightLowerLeg, [15, 0, 0]);
});
