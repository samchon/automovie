import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { GestureJointAngles } from "./GestureJointAngles";
import { write } from "./write";

describe("write", () => {
  test("sets a bone's angles when not additive", () => {
    const joints: GestureJointAngles = { head: [1, 2, 3] };
    write(joints, false, "head", 4, 5, 6);
    assert.deepEqual(joints, { head: [4, 5, 6] });
  });

  test("adds to a bone's angles when additive", () => {
    const joints: GestureJointAngles = { head: [1, 2, 3] };
    write(joints, true, "head", 4, 5, 6);
    assert.deepEqual(joints, { head: [5, 7, 9] });
  });

  test("adds to zero for a bone the record lacks, leaving others", () => {
    const joints: GestureJointAngles = { neck: [1, 1, 1] };
    write(joints, true, "head", 4, -5, 0);
    assert.deepEqual(joints, { neck: [1, 1, 1], head: [4, -5, 0] });
  });
});
