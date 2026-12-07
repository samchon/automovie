import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
