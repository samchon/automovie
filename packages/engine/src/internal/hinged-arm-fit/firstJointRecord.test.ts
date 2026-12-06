import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { firstJointRecord } from "./firstJointRecord";

describe("firstJointRecord", () => {
  test("reads the first record of a duplicated bone", () => {
    const first = { bone: "leftUpperLeg" as const, flexion: 10, abduction: 0, twist: 0 };
    const pose = {
      skeleton: "humanoid",
      root: null,
      joints: [first, { bone: "leftUpperLeg" as const, flexion: 20, abduction: 0, twist: 0 }],
    };
    assert.equal(firstJointRecord(pose, "leftUpperLeg"), first);
  });

  test("reads clinical zero for an absent bone", () => {
    const pose = { skeleton: "humanoid", root: null, joints: [] };
    assert.deepEqual(firstJointRecord(pose, "rightLowerArm"), {
      bone: "rightLowerArm",
      flexion: 0,
      abduction: 0,
      twist: 0,
    });
  });
});
