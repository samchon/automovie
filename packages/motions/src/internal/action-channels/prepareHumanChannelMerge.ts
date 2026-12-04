import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
} from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_CHANNEL_TURN } from "./HUMAN_CHANNEL_TURN";
import { humanChannelClaims } from "./humanChannelClaims";
import { humanChannelDigit } from "./humanChannelDigit";
import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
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
  const head: boolean = owned.includes("head");
  const turn: boolean = owned.includes("trunkTurn");
  const limbs: ILimbs = {
    leftArm: owned.includes("leftArm"),
    rightArm: owned.includes("rightArm"),
    leftLeg: owned.includes("leftLeg"),
    rightLeg: owned.includes("rightLeg"),
  };
  const left: IHand = prepareHand(owned, true);
  const right: IHand = prepareHand(owned, false);
  const claimed: ICovers = prepareCovers({
    trunk,
    head,
    turn,
    limbs,
    left,
    right,
  });
  // Each bone's claim, decided once by its place among the rig's bones.
  const owns: readonly boolean[] = AutoMovieEngineBoneNames.map(
    (bone: AutoMovieHumanoidBone): boolean => claimed(bone),
  );
  const covers: ICovers = (bone: AutoMovieHumanoidBone): boolean =>
    owns[AutoMovieEngineBoneIndex[bone]]!;
  return (
    base: IAutoMovieMotionHumanPosture,
    written: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    // Each record's own keys in their order, then each value read by its key:
    // the order `Object.entries` gives, without a pair per joint.
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    const kept: IAutoMovieMotionHumanPosture["joints"] = base.joints;
    for (const bone of Object.keys(kept) as AutoMovieHumanoidBone[])
      if (!covers(bone)) joints[bone] = kept[bone];
    const taken: IAutoMovieMotionHumanPosture["joints"] = written.joints;
    for (const bone of Object.keys(taken) as AutoMovieHumanoidBone[])
      if (covers(bone)) joints[bone] = taken[bone];

    // Each digit's goal goes with its digit; a posture that has none keeps
    // none, so a merge without digit goals is the merge it always was.
    const digits: IAutoMovieMotionHumanPosture["digits"] = digited(
      left,
      right,
      base.digits,
      written.digits,
    );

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
      limbs: limbed(limbs, base.limbs, written.limbs),
      ...(digits === undefined ? {} : { digits }),
      ...(rotation === undefined ? {} : { rotation }),
      ...(compression === undefined ? {} : { compression }),
    };
  };
}

/* The limbs a claim owns. */
interface ILimbs {
  leftArm: boolean;
  rightArm: boolean;
  leftLeg: boolean;
  rightLeg: boolean;
}

/* A hand's claim: the whole hand, and each digit, named or of a whole hand. */
interface IHand {
  hand: boolean;
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  little: boolean;
}

/* Whether the claims cover a bone's joint. */
type ICovers = (bone: AutoMovieHumanoidBone) => boolean;

/*
 * Prepare a hand's claim.
 */
function prepareHand(
  owned: readonly AutoMovieMotionHumanChannelClaim[],
  left: boolean,
): IHand {
  return {
    hand: owned.includes(left ? "leftHand" : "rightHand"),
    thumb: humanChannelClaims(owned, left ? "leftThumb" : "rightThumb"),
    index: humanChannelClaims(owned, left ? "leftIndex" : "rightIndex"),
    middle: humanChannelClaims(owned, left ? "leftMiddle" : "rightMiddle"),
    ring: humanChannelClaims(owned, left ? "leftRing" : "rightRing"),
    little: humanChannelClaims(owned, left ? "leftLittle" : "rightLittle"),
  };
}

/*
 * Prepare whether the claims cover a bone's joint: its channel's claim, the
 * trunk turn's bones, or its digit's claim; a claimed whole hand covers every
 * finger of it.
 */
function prepareCovers(claims: {
  trunk: boolean;
  head: boolean;
  turn: boolean;
  limbs: ILimbs;
  left: IHand;
  right: IHand;
}): ICovers {
  const { trunk, head, turn, limbs, left, right } = claims;
  function digit(bone: AutoMovieHumanoidBone): boolean {
    const own: AutoMovieHumanDigit | undefined = humanChannelDigit(bone);
    switch (own) {
      case "leftThumb":
        return left.thumb;
      case "leftIndex":
        return left.index;
      case "leftMiddle":
        return left.middle;
      case "leftRing":
        return left.ring;
      case "leftLittle":
        return left.little;
      case "rightThumb":
        return right.thumb;
      case "rightIndex":
        return right.index;
      case "rightMiddle":
        return right.middle;
      case "rightRing":
        return right.ring;
      case "rightLittle":
        return right.little;
      case undefined:
        return false;
    }
  }
  return (bone: AutoMovieHumanoidBone): boolean => {
    switch (motionHumanChannel(bone)) {
      case "root":
        return false;
      case "trunk":
        return trunk || (turn && HUMAN_CHANNEL_TURN.includes(bone));
      case "head":
        return head;
      case "leftArm":
        return limbs.leftArm;
      case "rightArm":
        return limbs.rightArm;
      case "leftHand":
        return left.hand || digit(bone);
      case "rightHand":
        return right.hand || digit(bone);
      case "leftLeg":
        return limbs.leftLeg;
      case "rightLeg":
        return limbs.rightLeg;
    }
  };
}

/*
 * The limb goals of a merge, each present one with its limb's claim.
 */
function limbed(
  claims: ILimbs,
  base: IAutoMovieMotionHumanPosture["limbs"],
  written: IAutoMovieMotionHumanPosture["limbs"],
): IAutoMovieMotionHumanPosture["limbs"] {
  const leftArm: IAutoMovieHumanLimbGoal | undefined = (
    claims.leftArm ? written : base
  ).leftArm;
  const rightArm: IAutoMovieHumanLimbGoal | undefined = (
    claims.rightArm ? written : base
  ).rightArm;
  const leftLeg: IAutoMovieHumanLimbGoal | undefined = (
    claims.leftLeg ? written : base
  ).leftLeg;
  const rightLeg: IAutoMovieHumanLimbGoal | undefined = (
    claims.rightLeg ? written : base
  ).rightLeg;
  return {
    ...(leftArm === undefined ? {} : { leftArm }),
    ...(rightArm === undefined ? {} : { rightArm }),
    ...(leftLeg === undefined ? {} : { leftLeg }),
    ...(rightLeg === undefined ? {} : { rightLeg }),
  };
}

/*
 * The digit goals of a merge, each present one with its digit's claim; none
 * where no digit has a goal.
 */
function digited(
  left: IHand,
  right: IHand,
  base: IAutoMovieMotionHumanPosture["digits"],
  written: IAutoMovieMotionHumanPosture["digits"],
): IAutoMovieMotionHumanPosture["digits"] {
  if (base === undefined && written === undefined) return undefined;
  const leftThumb: IDigit = (left.thumb ? written : base)?.leftThumb;
  const leftIndex: IDigit = (left.index ? written : base)?.leftIndex;
  const leftMiddle: IDigit = (left.middle ? written : base)?.leftMiddle;
  const leftRing: IDigit = (left.ring ? written : base)?.leftRing;
  const leftLittle: IDigit = (left.little ? written : base)?.leftLittle;
  const rightThumb: IDigit = (right.thumb ? written : base)?.rightThumb;
  const rightIndex: IDigit = (right.index ? written : base)?.rightIndex;
  const rightMiddle: IDigit = (right.middle ? written : base)?.rightMiddle;
  const rightRing: IDigit = (right.ring ? written : base)?.rightRing;
  const rightLittle: IDigit = (right.little ? written : base)?.rightLittle;
  if (
    leftThumb === undefined &&
    leftIndex === undefined &&
    leftMiddle === undefined &&
    leftRing === undefined &&
    leftLittle === undefined &&
    rightThumb === undefined &&
    rightIndex === undefined &&
    rightMiddle === undefined &&
    rightRing === undefined &&
    rightLittle === undefined
  )
    return undefined;
  return {
    ...(leftThumb === undefined ? {} : { leftThumb }),
    ...(leftIndex === undefined ? {} : { leftIndex }),
    ...(leftMiddle === undefined ? {} : { leftMiddle }),
    ...(leftRing === undefined ? {} : { leftRing }),
    ...(leftLittle === undefined ? {} : { leftLittle }),
    ...(rightThumb === undefined ? {} : { rightThumb }),
    ...(rightIndex === undefined ? {} : { rightIndex }),
    ...(rightMiddle === undefined ? {} : { rightMiddle }),
    ...(rightRing === undefined ? {} : { rightRing }),
    ...(rightLittle === undefined ? {} : { rightLittle }),
  };
}

/* A digit's goal, when it has one. */
type IDigit = IAutoMovieHumanDigitGoal | undefined;
