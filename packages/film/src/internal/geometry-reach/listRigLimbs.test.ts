import type { IAutoMovieBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createSkeleton } from "../test/archetypes/createSkeleton";
import { listRigLimbs } from "./listRigLimbs";

function names(bones: IAutoMovieBone[]): string[] {
  return listRigLimbs({ bones }).map((limb) =>
    limb.map((bone) => bone.bone).join(">"),
  );
}

describe("listRigLimbs", (): void => {
  /**
   * Scenarios:
   *
   * 1. The tree of the test rig branches at the hips and at the chest, so each
   *    arm, the neck and the leg are limbs, and the trunk is one too.
   * 2. A rig without a branch is one limb from its root to its last joint.
   * 3. No joints are no limbs.
   */
  test("the joint tree alone divides a rig into limbs", (): void => {
    const bones: IAutoMovieBone[] = createSkeleton().bones;
    assert.deepEqual(names(bones), [
      "hips",
      "spine>chest",
      "leftUpperLeg>leftLowerLeg",
      "neck>head",
      "leftUpperArm>leftLowerArm>leftHand",
      "rightUpperArm>rightLowerArm",
    ]);
    assert.deepEqual(
      names(bones.filter((bone) => !/Arm|Hand|Leg/.test(bone.bone))),
      ["hips>spine>chest>neck>head"],
    );
    assert.deepEqual(names([]), []);
  });
});
