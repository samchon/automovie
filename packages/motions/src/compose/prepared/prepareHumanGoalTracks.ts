import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanGoalKey } from "./IHumanGoalKey";
import { displayHumanGoalKey } from "./displayHumanGoalKey";
import { prepareHumanGoalJoint } from "./prepareHumanGoalJoint";
import { prepareHumanGoalLimb } from "./prepareHumanGoalLimb";

/*
 * The limb and digit goals that key postures hold, as tracks. Each key is fitted
 * once, as it is displayed, and read back: a limb as its wrist's or ankle's
 * frame with its swivel and twist, in the world or in the bone its goal is
 * attached to, and a digit as its bones' angles. The evaluator then closes each
 * limb on its frame at every sample.
 */
export function prepareHumanGoalTracks(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanGoalKey[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const poses: readonly IAutoMoviePose[] = keys.map(
    (key: IHumanGoalKey): IAutoMoviePose => displayHumanGoalKey(context, key),
  );
  const first: IAutoMovieMotionHumanPosture = keys[0]!.posture;
  return [
    ...(["leftLeg", "rightLeg", "leftArm", "rightArm"] as const).flatMap(
      (limb: AutoMovieHumanLimb): IAutoMovieMotionHumanPreparedTrack[] => {
        const goal: IAutoMovieHumanLimbGoal | undefined = first.limbs[limb];
        return goal === undefined
          ? []
          : [prepareHumanGoalLimb(context, limb, goal.on, keys, poses, from, to)];
      },
    ),
    ...(Object.keys(first.digits ?? {}) as AutoMovieHumanDigit[]).flatMap(
      (digit: AutoMovieHumanDigit): IAutoMovieMotionHumanPreparedTrack[] =>
        AutoMovieEngineKinematics.humanoidDigitBones(digit).map(
          (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
            prepareHumanGoalJoint(bone, keys, poses, from, to),
        ),
    ),
  ];
}
