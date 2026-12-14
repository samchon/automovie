import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBone } from "@automovie/interface";

import { prepareClampJointToSkeletonResolved } from "./prepareClampJointToSkeletonResolved";

describe("prepareClampJointToSkeletonResolved", (): void => {
  test("clamps against a declared skeleton constraint and falls back to humanoid ROM when constraint is null", (): void => {
    const customBone: IAutoMovieBone = {
      bone: "spine",
      parent: "hips",
      rest: {
        translation: { x: 0, y: 0.1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: {
        flexion: { min: -10, max: 12 },
        abduction: { min: -5, max: 5 },
        twist: { min: -8, max: 8 },
      },
    };
    let rigReads = 0;
    const clampCustom = prepareClampJointToSkeletonResolved("spine", customBone, () => {
      rigReads += 1;
      return undefined;
    });
    // Ungated box constraints do not read the rig frame.
    assert.equal(rigReads, 0);
    assert.deepEqual(clampCustom({ bone: "spine", flexion: 30, abduction: -20, twist: 15 }), {
      bone: "spine",
      flexion: 12,
      abduction: -5,
      twist: 8,
    });

    // A swing-twist gated constraint reads the rig frame once at preparation.
    let gatedReads = 0;
    const gatedBone: IAutoMovieBone = {
      ...customBone,
      bone: "leftUpperArm",
      constraint: {
        flexion: { min: 0, max: 120 },
        abduction: { min: -20, max: 40 },
        twist: { min: -30, max: 30 },
        swingTwist: { twist: { min: -30, max: 30 }, reach: 60 },
      },
    };
    prepareClampJointToSkeletonResolved("leftUpperArm", gatedBone, () => {
      gatedReads += 1;
      return undefined;
    });
    assert.equal(gatedReads, 1);

    // When found is undefined, readJointRomConstraint supplies the humanoid knee flexion table (no abduction/twist).
    const clampDefaultKnee = prepareClampJointToSkeletonResolved("leftLowerLeg", undefined, () => undefined);
    const clampedKnee = clampDefaultKnee({ bone: "leftLowerLeg", flexion: 500, abduction: 30, twist: 30 });
    assert.ok(clampedKnee.flexion! < 200 && clampedKnee.flexion! > 0);
    assert.equal(clampedKnee.abduction, 0);
    assert.equal(clampedKnee.twist, 0);
  });
});
