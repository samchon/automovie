import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanRigControlsJoint } from "./humanRigControlsJoint";

describe("humanRigControlsJoint", () => {
  test("returns a registered joint's exact spelling", () => {
    assert.equal(humanRigControlsJoint("leftLowerLeg"), "leftLowerLeg");
  });

  test("refuses a spelling that differs only in case", () => {
    assert.throws(() => humanRigControlsJoint("leftlowerleg"), /Unknown canonical Human joint/);
  });
});
