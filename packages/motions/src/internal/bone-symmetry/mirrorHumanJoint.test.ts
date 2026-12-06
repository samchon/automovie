import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirroredJoint } from "../arm-trajectory/human-arm-mirror/mirroredJoint";
import { mirrorHumanJoint } from "./mirrorHumanJoint";

describe("mirrorHumanJoint", () => {
  test("mirrors a lone joint as the arm mirror mirrors it within a pose", () => {
    for (const joint of [
      { bone: "leftUpperArm", flexion: 40, abduction: 25, twist: -10 },
      { bone: "rightHand", flexion: null, abduction: 5, twist: null },
      { bone: "spine", flexion: 10, abduction: 8, twist: 12 },
    ] as const)
      assert.deepEqual(mirrorHumanJoint(joint), mirroredJoint(joint), joint.bone);
  });

  test("returns a mirrored joint to its own side when mirrored twice", () => {
    const joint = { bone: "leftLowerLeg", flexion: 30, abduction: -4, twist: 6 } as const;
    assert.deepEqual(mirrorHumanJoint(mirrorHumanJoint(joint)), joint);
  });
});
