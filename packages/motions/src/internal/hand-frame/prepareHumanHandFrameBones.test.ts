import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanHandFrameBones } from "./prepareHumanHandFrameBones";

test("requests the wrist first and includes a separate digit bone only once", () => {
  assert.deepEqual(prepareHumanHandFrameBones("leftHand", "leftHand"), [
    "leftHand",
  ]);
  assert.deepEqual(prepareHumanHandFrameBones("rightHand", "rightIndexDistal"), [
    "rightHand",
    "rightIndexDistal",
  ]);
});
