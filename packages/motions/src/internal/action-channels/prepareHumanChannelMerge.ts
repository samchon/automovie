import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanChannelHand } from "./IHumanChannelHand";
import type { IHumanChannelLimbs } from "./IHumanChannelLimbs";
import { humanChannelCovers } from "./humanChannelCovers";
import { mergeHumanChannelDigits } from "./mergeHumanChannelDigits";
import { mergeHumanChannelLimbs } from "./mergeHumanChannelLimbs";
import { prepareHumanChannelHand } from "./prepareHumanChannelHand";

/**
 * Prepare the immutable claim decisions of repeated posture merges. Actual
 * joint triples, goals, roots and optional fields remain inputs of every
 * call, and the returned records keep merge's original ownership.
 * Parameter channels: The fixed channel/digit/trunk-turn claims, copied at
 * preparation.
 * Returns: The same merge with fixed channel, trunk-turn and digit claims. Its
 * joints keep each record's own order, the base's then the written ones.
 */
export function prepareHumanChannelMerge(
  channels: readonly AutoMovieMotionHumanChannelClaim[],
): (
  base: IAutoMovieMotionHumanPosture,
  written: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const owned: readonly AutoMovieMotionHumanChannelClaim[] = [...channels];
  const root: boolean = owned.includes("root");
  const trunk: boolean = owned.includes("trunk");
  const limbs: IHumanChannelLimbs = {
    leftArm: owned.includes("leftArm"),
    rightArm: owned.includes("rightArm"),
    leftLeg: owned.includes("leftLeg"),
    rightLeg: owned.includes("rightLeg"),
  };
  const left: IHumanChannelHand = prepareHumanChannelHand(owned, true);
  const right: IHumanChannelHand = prepareHumanChannelHand(owned, false);
  // Each bone's claim, decided once by its place among the rig's bones.
  const owns: readonly boolean[] = AutoMovieEngineBoneNames.map(
    (bone: AutoMovieHumanoidBone): boolean => humanChannelCovers(owned, bone),
  );
  return (
    base: IAutoMovieMotionHumanPosture,
    written: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    // Each record's own keys in their order, then each value read by its key:
    // the order `Object.entries` gives, without a pair per joint.
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    const kept: IAutoMovieMotionHumanPosture["joints"] = base.joints;
    for (const bone of Object.keys(kept) as AutoMovieHumanoidBone[])
      if (!owns[AutoMovieEngineBoneIndex[bone]]!) joints[bone] = kept[bone];
    const taken: IAutoMovieMotionHumanPosture["joints"] = written.joints;
    for (const bone of Object.keys(taken) as AutoMovieHumanoidBone[])
      if (owns[AutoMovieEngineBoneIndex[bone]]!) joints[bone] = taken[bone];

    // Each digit's goal goes with its digit; a posture that has none keeps
    // none, so a merge without digit goals is the merge it always was.
    const digits: IAutoMovieMotionHumanPosture["digits"] =
      mergeHumanChannelDigits(left, right, base.digits, written.digits);

    // A whole-body rotation turns the root, so it goes with the root's
    // channel; a posture that has none keeps none.
    const rotation: IAutoMovieHumanPostureRotation | undefined = (
      root ? written : base
    ).rotation;
    // The chest's compression goes with the trunk.
    const compression: number | undefined = (trunk ? written : base)
      .compression;
    return {
      root: root ? written.root : base.root,
      yaw: root ? written.yaw : base.yaw,
      pitch: trunk ? written.pitch : base.pitch,
      roll: trunk ? written.roll : base.roll,
      joints,
      limbs: mergeHumanChannelLimbs(limbs, base.limbs, written.limbs),
      ...(digits === undefined ? {} : { digits }),
      ...(rotation === undefined ? {} : { rotation }),
      ...(compression === undefined ? {} : { compression }),
    };
  };
}
