import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetScale } from "./humanArmJetScale";

describe("humanArmJetScale", () => {
  test("multiplies the value and both derivatives by a constant", () => {
    assert.deepEqual(humanArmJetScale([1, -2, 0.5], 4), [4, -8, 2]);
    assert.deepEqual(humanArmJetScale([1, -2, 0.5], 0), [0, -0, 0]);
  });
});
