import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPelvicShareJoint } from "./humanPelvicShareJoint";

describe("humanPelvicShareJoint", () => {
  test("leaves extension intact and subtracts just the available share from flexion", () => {
    assert.equal(humanPelvicShareJoint(-10), -10);
    assert.equal(humanPelvicShareJoint(0), 0);
    assert.equal(humanPelvicShareJoint(24), 17);
    assert.equal(humanPelvicShareJoint(96), 78.25);
  });
});
