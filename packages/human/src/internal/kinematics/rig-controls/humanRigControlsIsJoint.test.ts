import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsIsJoint } from "./humanRigControlsIsJoint";

describe("humanRigControlsIsJoint", () => {
  test("admits the catalogue's joints on either side and nothing else", () => {
    assert.equal(humanRigControlsIsJoint("rightLowerLeg"), true);
    assert.equal(humanRigControlsIsJoint("leftLowerArm"), true);
    assert.equal(humanRigControlsIsJoint("leftlowerleg"), false);
    assert.equal(humanRigControlsIsJoint("legs.left.knee.flexion"), false);
  });
});
