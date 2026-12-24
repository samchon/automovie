import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBone, IAutoMovieJointPose } from "@automovie/interface";

import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { DEFAULT_HUMANOID_TURNS } from "../humanoid-rom/DEFAULT_HUMANOID_TURNS";
import { prepareClampJointToSkeletonResolved } from "./prepareClampJointToSkeletonResolved";

describe("prepareClampJointToSkeletonResolved", (): void => {
  test("clamps against a declared skeleton constraint and leaves a bone without one free", (): void => {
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

    // A bone that is absent or states no range is free, whatever its name.
    const free: IAutoMovieJointPose = { bone: "leftLowerLeg", flexion: 500, abduction: 30, twist: 30 };
    assert.equal(prepareClampJointToSkeletonResolved("leftLowerLeg", undefined, () => undefined)(free), free);

    // A knee that states its range has no abduction, and its shin turns outward only once it is bent.
    const clampDefaultKnee = prepareClampJointToSkeletonResolved(
      "leftLowerLeg",
      { ...gatedBone, bone: "leftLowerLeg", constraint: DEFAULT_HUMANOID_ROM.leftLowerLeg! },
      () => undefined,
    );
    const clampedKnee = clampDefaultKnee({ bone: "leftLowerLeg", flexion: 500, abduction: 30, twist: 30 });
    assert.ok(clampedKnee.flexion! < 200 && clampedKnee.flexion! > 0);
    assert.equal(clampedKnee.abduction, 0);
    assert.equal(clampedKnee.twist, 20);
    for (const [flexion, outward] of [[0, 0], [45, 10], [90, 20]])
      assert.ok(Math.abs(clampDefaultKnee({ bone: "leftLowerLeg", flexion: flexion!, abduction: 0, twist: 30 }).twist! - outward!) < 1e-9);
    assert.equal(clampDefaultKnee({ bone: "leftLowerLeg", flexion: 45, abduction: 0, twist: -30 }).twist, -20);
    assert.equal(clampDefaultKnee({ bone: "leftLowerLeg", flexion: 0, abduction: 0, twist: -30 }).twist, 0);
    // What comes with the bend is inside of the range at every bend.
    for (const { rows } of DEFAULT_HUMANOID_TURNS)
      for (const { at, turn } of rows)
        assert.equal(clampDefaultKnee({ bone: "leftLowerLeg", flexion: at, abduction: 0, twist: turn }).twist, turn);
  });
});
