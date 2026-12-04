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

import { prepareDisplayHumanGoalKey } from "../../internal/prepared-tracks/prepareDisplayHumanGoalKey";
import { prepareHumanGoalJoint } from "../../internal/action-preparation/prepareHumanGoalJoint";
import { prepareHumanGoalLimb } from "../../internal/action-preparation/prepareHumanGoalLimb";
import type { IHumanGoalKey } from "../../internal/prepared-tracks/IHumanGoalKey";
import type { IHumanShownGoalKey } from "../../internal/prepared-tracks/IHumanShownGoalKey";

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
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const display: (key: IHumanGoalKey) => IAutoMoviePose =
    prepareDisplayHumanGoalKey(context);
  const shown: readonly IHumanShownGoalKey[] = keys.map(
    (key: IHumanGoalKey): IHumanShownGoalKey => ({
      ...key,
      pose: display(key),
    }),
  );
  const first: IAutoMovieMotionHumanPosture = keys[0]!.posture;
  return [
    ...(["leftLeg", "rightLeg", "leftArm", "rightArm"] as const).flatMap(
      (limb: AutoMovieHumanLimb): IAutoMovieMotionHumanPreparedTrack[] => {
        const goal: IAutoMovieHumanLimbGoal | undefined = first.limbs[limb];
        return goal === undefined
          ? []
          : [prepareHumanGoalLimb(context, limb, goal.on, shown, start, end)];
      },
    ),
    ...(Object.keys(first.digits ?? {}) as AutoMovieHumanDigit[]).flatMap(
      (digit: AutoMovieHumanDigit): IAutoMovieMotionHumanPreparedTrack[] =>
        AutoMovieEngineKinematics.humanoidDigitBones(digit).map(
          (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
            prepareHumanGoalJoint(bone, shown, start, end),
        ),
    ),
  ];
}
