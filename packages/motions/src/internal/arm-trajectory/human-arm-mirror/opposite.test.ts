import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { opposite } from "./opposite";

describe("opposite", () => {
  test("names the mirror bone of an indexed bone", () => {
    assert.deepStrictEqual(
      [opposite("leftHand"), opposite("rightShoulder"), opposite("spine"), opposite("head")],
      ["rightHand", "leftShoulder", "spine", "head"],
    );
  });

  test("swaps the side of a name no bone index holds", () => {
    assert.deepStrictEqual([opposite("leftStirrup"), opposite("rightRein"), opposite("saddle")], ["rightStirrup", "leftRein", "saddle"]);
  });
});
