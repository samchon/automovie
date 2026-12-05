import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanArmJetSub } from "./humanArmJetSub";

describe("humanArmJetSub", () => {
  test("subtracts values and both derivatives", () => {
    assert.deepEqual(humanArmJetSub([1, 2, 3], [10, -20, 30]), [-9, 22, -27]);
  });

  test("gives zero for a jet minus itself", () => {
    assert.deepEqual(humanArmJetSub([4, -5, 6], [4, -5, 6]), [0, 0, 0]);
  });
});
