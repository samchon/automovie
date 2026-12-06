import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { GestureJointAngles } from "./GestureJointAngles";
import { prepareAdd } from "./prepareAdd";
import { prepareAt } from "./prepareAt";

describe("prepareAdd", () => {
  test("adds the same deltas the direct reader sets onto the caller's record", () => {
    const set: GestureJointAngles = prepareAt("chinLift", 1, 1)(0.5, 1);
    const joints: GestureJointAngles = { head: [2, 0, -1], chest: [4, 0, 0] };
    prepareAdd("chinLift", 1, 1)(joints, 0.5, 1);
    assert.deepEqual(joints, {
      head: [2 + set.head![0], set.head![1], -1 + set.head![2]],
      chest: [4, 0, 0],
    });
  });
});
