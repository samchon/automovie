import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { HumanRigControlsCompiledChannel } from "./HumanRigControlsCompiledChannel";
import { humanRigControlsScalar } from "./humanRigControlsScalar";

const ROW: HumanRigControlsCompiledChannel = {
  path: "arms.left.elbow.flexion",
  bone: "leftLowerArm",
  parts: ["arms", "left", "elbow", "flexion"],
  minimum: -2.75,
  maximum: 147.3,
};

describe("humanRigControlsScalar", () => {
  test("reads clinical neutral from an omitted region or an omitted field", () => {
    assert.equal(humanRigControlsScalar({}, ROW), 0);
    assert.equal(humanRigControlsScalar({ arms: { left: { elbow: {} }, right: {} } }, ROW), 0);
  });

  test("reads the authored value along the compiled path", () => {
    assert.equal(humanRigControlsScalar({ arms: { left: { elbow: { flexion: 32 } }, right: {} } }, ROW), 32);
  });
});
