import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannelClaim,
  AutoMovieMotionHumanChannel as AutoMovieMotionHumanChannelContract,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_POSTURE_DIGITS } from "../../posture/internal/HUMAN_POSTURE_DIGITS";
import { motionHumanChannel } from "./motionHumanChannel";
import { humanChannelClaims } from "./humanChannelClaims";
import { HUMAN_CHANNEL_TURN } from "./HUMAN_CHANNEL_TURN";
import { humanChannelDigit } from "./humanChannelDigit";

/*
 * Prepare the immutable claim decisions of repeated posture merges. Actual
 * joint triples, goals, roots and optional fields remain inputs of every
 * call, and the returned records keep merge's original ownership.
 * Parameter channels: The fixed channel/digit/trunk-turn claims, copied at
 * preparation.
 * Returns: The same merge with fixed channel, trunk-turn and digit claims.
 */
export function prepareHumanChannelMerge(
  channels: readonly AutoMovieMotionHumanChannelClaim[],
): (
  base: IAutoMovieMotionHumanPosture,
  written: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const fixed: readonly AutoMovieMotionHumanChannelClaim[] = [...channels];
  const owned: readonly AutoMovieMotionHumanChannelClaim[] = Array.from(fixed).filter(
(item: AutoMovieMotionHumanChannelClaim, index: number, list: readonly AutoMovieMotionHumanChannelClaim[]): boolean => list.indexOf(item) === index,
);
  const digits: readonly AutoMovieHumanDigit[] = Array.from(HUMAN_POSTURE_DIGITS.filter((digit: AutoMovieHumanDigit): boolean =>
      humanChannelClaims(fixed, digit),
    )).filter(
(item: AutoMovieHumanDigit, index: number, list: readonly AutoMovieHumanDigit[]): boolean => list.indexOf(item) === index,
);
  const turn: boolean = owned.includes("trunkTurn");
  const individualDigits: boolean = HUMAN_POSTURE_DIGITS.some(
    (digit: AutoMovieHumanDigit): boolean => owned.includes(digit),
  );
  function coversBone(bone: AutoMovieHumanoidBone): boolean {
    if (owned.includes(motionHumanChannel(bone))) return true;
    if (turn && HUMAN_CHANNEL_TURN.includes(bone)) return true;
    // The channel already covers every finger of a claimed whole hand.
    if (!individualDigits) return false;
    const own: AutoMovieHumanDigit | undefined = humanChannelDigit(bone);
    return own !== undefined && digits.includes(own);
  }
  function owns(channel: AutoMovieMotionHumanChannelContract): boolean {
    return owned.includes(channel);
  }
  function ownsDigit(digit: AutoMovieHumanDigit): boolean {
    return digits.includes(digit);
  }
  return (
    base: IAutoMovieMotionHumanPosture,
    written: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture =>
    merged(base, written, owns, coversBone, ownsDigit);
}

/*
 * Keep cold and prepared selection identical, including property insertion
 * order.
 */
function merged(
  base: IAutoMovieMotionHumanPosture,
  written: IAutoMovieMotionHumanPosture,
  owns: (channel: AutoMovieMotionHumanChannelContract) => boolean,
  coversBone: (bone: AutoMovieHumanoidBone) => boolean,
  ownsDigit: (digit: AutoMovieHumanDigit) => boolean,
): IAutoMovieMotionHumanPosture {
  // Each record's own keys in their order, then each value read by its key:
  // the order `Object.entries` gives, without a pair per joint.
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  const kept: IAutoMovieMotionHumanPosture["joints"] = base.joints;
  for (const bone of Object.keys(kept) as AutoMovieHumanoidBone[]) {
    const angles: readonly [number, number, number] | undefined = kept[bone];
    if (!coversBone(bone)) joints[bone] = angles;
  }
  const taken: IAutoMovieMotionHumanPosture["joints"] = written.joints;
  for (const bone of Object.keys(taken) as AutoMovieHumanoidBone[]) {
    const angles: readonly [number, number, number] | undefined = taken[bone];
    if (coversBone(bone)) joints[bone] = angles;
  }

  // Each digit's goal goes with its digit; a posture that has none keeps
  // none, so a merge without digit goals is the merge it always was.
  let digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined;
  for (const d of HUMAN_POSTURE_DIGITS) {
    const goal: IAutoMovieHumanDigitGoal | undefined = (
      ownsDigit(d) ? written : base
    ).digits?.[d];
    if (goal !== undefined) (digits ??= {})[d] = goal;
  }
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const limb of LIMBS) {
    const goal: IAutoMovieHumanLimbGoal | undefined = (
      owns(limb) ? written : base
    ).limbs[limb];
    if (goal !== undefined) limbs[limb] = goal;
  }

  // A whole-body rotation turns the root, so it goes with the root's
  // channel; a posture that has none keeps none.
  const rotation: IAutoMovieHumanPostureRotation | undefined = (
    owns("root") ? written : base
  ).rotation;
  // The chest's compression goes with the trunk.
  const compression: number | undefined = (owns("trunk") ? written : base)
    .compression;
  return {
    root: owns("root") ? written.root : base.root,
    yaw: owns("root") ? written.yaw : base.yaw,
    pitch: owns("trunk") ? written.pitch : base.pitch,
    roll: owns("trunk") ? written.roll : base.roll,
    joints,
    limbs,
    ...(digits === undefined ? {} : { digits }),
    ...(rotation === undefined ? {} : { rotation }),
    ...(compression === undefined ? {} : { compression }),
  };
}

/*
 * The four limbs a merge reads a goal of, in the order it writes them.
 */
const LIMBS: readonly ["leftArm", "rightArm", "leftLeg", "rightLeg"] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];
