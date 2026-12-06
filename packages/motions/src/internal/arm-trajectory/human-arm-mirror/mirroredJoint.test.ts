import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mirroredJoint } from "./mirroredJoint";

describe("mirroredJoint", () => {
  test("moves a sided joint to the other side with its clinical angles", () => {
    assert.deepStrictEqual(
      mirroredJoint({ bone: "leftUpperArm", flexion: 30, abduction: 15, twist: -10 }),
      { bone: "rightUpperArm", flexion: 30, abduction: 15, twist: -10 },
    );
  });

  test("negates a central joint's abduction and twist and keeps its flexion", () => {
    assert.deepStrictEqual(
      mirroredJoint({ bone: "spine", flexion: 12, abduction: 7, twist: -3 }),
      { bone: "spine", flexion: 12, abduction: -7, twist: 3 },
    );
  });

  test("keeps a central joint's absent angles absent", () => {
    assert.deepStrictEqual(
      mirroredJoint({ bone: "neck", flexion: 5, abduction: null, twist: null }),
      { bone: "neck", flexion: 5, abduction: null, twist: null },
    );
  });

  test("is its own inverse", () => {
    for (const joint of [
      { bone: "rightLowerArm", flexion: 80, abduction: 0, twist: 45 },
      { bone: "chest", flexion: -4, abduction: 2.5, twist: 0 },
    ] as const)
      assert.deepStrictEqual(mirroredJoint(mirroredJoint(joint)), joint);
  });
});
