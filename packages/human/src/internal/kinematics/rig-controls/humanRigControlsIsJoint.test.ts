import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanRigControlsIsJoint } from "./humanRigControlsIsJoint";

describe("humanRigControlsIsJoint", () => {
  test("admits the catalogue's joints on either side and nothing else", () => {
    assert.equal(humanRigControlsIsJoint("rightLowerLeg"), true);
    assert.equal(humanRigControlsIsJoint("leftLowerArm"), true);
    assert.equal(humanRigControlsIsJoint("leftlowerleg"), false);
    assert.equal(humanRigControlsIsJoint("legs.left.knee.flexion"), false);
  });
});
