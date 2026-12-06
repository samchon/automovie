import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { GestureJointAngles } from "./GestureJointAngles";
import { prepareAt } from "./prepareAt";

describe("prepareAt", () => {
  test("returns a fresh record at each sample, so reading twice never accumulates", () => {
    const at: (u: number, envelope: number) => GestureJointAngles = prepareAt("chinLift", 1, 1);
    const first: GestureJointAngles = at(0.5, 1);
    const again: GestureJointAngles = at(0.5, 1);
    assert.notEqual(first, again);
    assert.deepEqual(first, again);
  });

  test("reads a kind with no direct joints as an empty record", () => {
    assert.deepEqual(prepareAt("wave", 3, 1)(0.5, 1), {});
  });
});
