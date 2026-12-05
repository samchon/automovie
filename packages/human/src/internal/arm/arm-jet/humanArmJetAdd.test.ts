import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetAdd } from "./humanArmJetAdd";

describe("humanArmJetAdd", () => {
  test("adds values and both derivatives, as differentiation is linear", () => {
    assert.deepEqual(humanArmJetAdd([1, 2, 3], [10, -20, 30]), [11, -18, 33]);
    assert.deepEqual(humanArmJetAdd([1, 2, 3], [0, 0, 0]), [1, 2, 3]);
  });
});
