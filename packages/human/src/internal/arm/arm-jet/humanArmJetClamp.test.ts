import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetClamp } from "./humanArmJetClamp";

describe("humanArmJetClamp", () => {
  test("passes a jet inside the unit interval through unchanged", () => {
    assert.deepEqual(humanArmJetClamp([0.4, 2, -3]), [0.4, 2, -3]);
  });

  test("replaces a jet at or past either end with that end as a constant", () => {
    assert.deepEqual(humanArmJetClamp([-0.1, 2, 1]), [0, 0, 0]);
    assert.deepEqual(humanArmJetClamp([0, 2, 1]), [0, 0, 0]);
    assert.deepEqual(humanArmJetClamp([1, 2, 1]), [1, 0, 0]);
    assert.deepEqual(humanArmJetClamp([7, -2, 1]), [1, 0, 0]);
  });
});
