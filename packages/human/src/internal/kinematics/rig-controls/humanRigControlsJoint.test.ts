import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanRigControlsJoint } from "./humanRigControlsJoint";

describe("humanRigControlsJoint", () => {
  test("returns a registered joint's exact spelling", () => {
    assert.equal(humanRigControlsJoint("leftLowerLeg"), "leftLowerLeg");
  });

  test("refuses a spelling that differs only in case", () => {
    assert.throws(() => humanRigControlsJoint("leftlowerleg"), /Unknown canonical Human joint/);
  });
});
