import assert from "node:assert/strict";
import type { IAutoMovieBone, IAutoMovieTransform } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { sweepHumanCaptureJoints } from "./sweepHumanCaptureJoints";

/**
 * @evidence contracts/development/common.md#meaningful-documentation The original one-sided sweep keeps its seek order as the pelvis and opposite arm join it.
 * @evidence contracts/development/testing.md#behavioral-verification Exercise a paired limb, an unpaired left bone and the root in one skeleton.
 * @evidence contracts/development/testing.md#independent-expectations Zero to forty gives twenty and forty. A strictly negative range contributes its two bounds and their midpoint. The other axes hold an explicit zero only where their range admits it: flexion from zero to forty does, while the absent abduction and the twist from minus twenty to minus ten stay null.
 */
test("the sweep keeps only distinct nonzero angles and covers the root and mirrored side", (): void => {
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  function bone(name: IAutoMovieBone["bone"]): IAutoMovieBone {
    return {
      bone: name,
      parent: name === "hips" ? null : "hips",
      rest,
      constraint: {
        flexion: { min: 0, max: 40 },
        abduction: null,
        twist: { min: -20, max: -10 },
      },
    };
  }
  const entries: IHumanCapturePoseEntry[] = sweepHumanCaptureJoints({
    bones: [bone("hips"), bone("leftUpperArm"), bone("rightUpperArm"), bone("leftUpperLeg")],
  });
  assert.deepEqual(entries.map((entry: IHumanCapturePoseEntry): string => entry.name), [
    "rightUpperArm.flexion20",
    "rightUpperArm.flexion40",
    "rightUpperArm.twist-20",
    "rightUpperArm.twist-15",
    "rightUpperArm.twist-10",
    "leftUpperLeg.flexion20",
    "leftUpperLeg.flexion40",
    "leftUpperLeg.twist-20",
    "leftUpperLeg.twist-15",
    "leftUpperLeg.twist-10",
    "hips.flexion20",
    "hips.flexion40",
    "hips.twist-20",
    "hips.twist-15",
    "hips.twist-10",
    "leftUpperArm.flexion20",
    "leftUpperArm.flexion40",
    "leftUpperArm.twist-20",
    "leftUpperArm.twist-15",
    "leftUpperArm.twist-10",
  ]);
  const turn: IHumanCapturePoseEntry = entries[3]!;
  assert.equal(turn.joints.length, 1);
  assert.equal(turn.joints[0]!.bone, "rightUpperArm");
  assert.equal(turn.joints[0]!.flexion, 0);
  assert.equal(turn.joints[0]!.abduction, null);
  assert.ok(Math.abs(turn.joints[0]!.twist! + 15) < 1e-12);
  const bend: IHumanCapturePoseEntry = entries[0]!;
  assert.equal(bend.joints[0]!.flexion, 20);
  assert.equal(bend.joints[0]!.abduction, null);
  assert.equal(bend.joints[0]!.twist, null);
});
