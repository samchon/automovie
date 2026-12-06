import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { otherSide } from "./otherSide";

describe("otherSide", () => {
  test("swaps a left or right prefix and keeps the rest of the name", () => {
    assert.deepStrictEqual(
      ["leftHand", "rightUpperArm", "leftIndexProximal", "right"].map(otherSide),
      ["rightHand", "leftUpperArm", "rightIndexProximal", "left"],
    );
  });

  test("leaves a central or unsided name unchanged", () => {
    assert.deepStrictEqual(["spine", "head", "hips", ""].map(otherSide), ["spine", "head", "hips", ""]);
  });

  test("is its own inverse", () => {
    for (const name of ["leftFoot", "rightToes", "chest"]) assert.equal(otherSide(otherSide(name)), name);
  });
});
