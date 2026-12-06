import { AutoMovieArchetypeQuadrupedSkeleton } from "../../animals/AutoMovieArchetypeQuadrupedSkeleton";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parentEquineSwimPose } from "./parentEquineSwimPose";

describe("parentEquineSwimPose", (): void => {
  test("hangs the axial bones from the trunk", (): void => {
    assert.equal(parentEquineSwimPose("trunk"), null);
    assert.equal(parentEquineSwimPose("neck"), "trunk");
    assert.equal(parentEquineSwimPose("head"), "neck");
    assert.equal(parentEquineSwimPose("hindquarters"), "trunk");
    assert.equal(parentEquineSwimPose("tail"), "hindquarters");
  });

  test("roots the fore limbs at their shoulder blades and the hind limbs at the hindquarters", (): void => {
    assert.equal(parentEquineSwimPose("leftForeScapula"), "trunk");
    assert.equal(parentEquineSwimPose("rightForeHumerus"), "rightForeScapula");
    assert.equal(parentEquineSwimPose("leftForeRadius"), "leftForeHumerus");
    assert.equal(parentEquineSwimPose("leftHindFemur"), "hindquarters");
    assert.equal(parentEquineSwimPose("rightHindPastern"), "rightHindCannon");
  });

  test("reaches the trunk from every skeleton bone without a cycle", (): void => {
    const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] = AutoMovieArchetypeQuadrupedSkeleton.BONES;
    for (const bone of bones) {
      let current: AutoMovieArchetypeQuadrupedBody.Bone | null = bone;
      let steps: number = 0;
      while (current !== null && current !== "trunk") {
        current = parentEquineSwimPose(current);
        assert.ok(++steps <= bones.length, `${bone} cycles`);
      }
      assert.equal(current, "trunk");
    }
  });
});
