import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameInputsJoint } from "./sameInputsJoint";

const JOINT: IAutoMovieJointPose = { bone: "leftLowerLeg", flexion: 30, abduction: null, twist: 0 };

test("matches a joint with the same bone and the same three angles", () => {
  assert.equal(sameInputsJoint(JOINT, { ...JOINT }), true);
});

test("tells apart a joint by its bone or any one angle", () => {
  assert.equal(sameInputsJoint(JOINT, { ...JOINT, bone: "rightLowerLeg" }), false);
  assert.equal(sameInputsJoint(JOINT, { ...JOINT, flexion: 31 }), false);
  assert.equal(sameInputsJoint(JOINT, { ...JOINT, abduction: 0 }), false);
  // Negative zero is a different input from zero.
  assert.equal(sameInputsJoint(JOINT, { ...JOINT, twist: -0 }), false);
});
