import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareReadRigJointAngle } from "./prepareReadRigJointAngle";

describe("prepareReadRigJointAngle", () => {
  test("reads the clinical angle unchanged without a frame and rest for null", () => {
    const read = prepareReadRigJointAngle("abduction", undefined);
    assert.equal(read({ flexion: 3, abduction: -27, twist: 9 }), -27);
    assert.equal(read({ flexion: 3, abduction: null, twist: 9 }), 0);
  });

  test("inverts clinical = sign * rig + neutral on the frame", () => {
    // 100 = -1 * rig + 10, so rig = -90.
    const read = prepareReadRigJointAngle("flexion", { sign: -1, neutral: 10 });
    assert.equal(read({ flexion: 100, abduction: null, twist: null }), -90);
    assert.equal(read({ flexion: null, abduction: 4, twist: 5 }), 0);
  });
});
