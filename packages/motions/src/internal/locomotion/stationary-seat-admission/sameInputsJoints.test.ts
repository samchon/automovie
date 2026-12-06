import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameInputsJoints } from "./sameInputsJoints";

const JOINTS: IAutoMovieMotionHumanPosture["joints"] = { leftLowerLeg: [30, 0, 0], rightUpperArm: [10, 5, -2] };

test("matches joints with the same bones at the same three angles", () => {
  assert.equal(sameInputsJoints(JOINTS, { rightUpperArm: [10, 5, -2], leftLowerLeg: [30, 0, 0] }), true);
  assert.equal(sameInputsJoints({}, {}), true);
});

test("tells apart joints by a bone either side lacks or one angle", () => {
  assert.equal(sameInputsJoints(JOINTS, { leftLowerLeg: [30, 0, 0] }), false);
  assert.equal(sameInputsJoints({ leftLowerLeg: [30, 0, 0] }, JOINTS), false);
  assert.equal(sameInputsJoints(JOINTS, { ...JOINTS, rightUpperArm: [10, 5, -3] }), false);
  // Negative zero is a different input from zero.
  assert.equal(sameInputsJoints(JOINTS, { ...JOINTS, leftLowerLeg: [30, -0, 0] }), false);
});
