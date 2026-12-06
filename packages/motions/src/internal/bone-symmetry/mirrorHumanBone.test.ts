import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirrorHumanBone } from "./mirrorHumanBone";

describe("mirrorHumanBone", () => {
  test("names a sided bone's twin on the other side", () => {
    assert.deepEqual(
      [mirrorHumanBone("leftHand"), mirrorHumanBone("rightUpperLeg"), mirrorHumanBone("leftIndexDistal")],
      ["rightHand", "leftUpperLeg", "rightIndexDistal"],
    );
  });

  test("keeps a midline bone its own twin", () => {
    assert.deepEqual([mirrorHumanBone("hips"), mirrorHumanBone("head")], ["hips", "head"]);
  });

  test("returns the original bone after mirroring twice", () => {
    for (const bone of ["leftToes", "rightShoulder", "spine"] as const)
      assert.equal(mirrorHumanBone(mirrorHumanBone(bone)), bone);
  });
});
