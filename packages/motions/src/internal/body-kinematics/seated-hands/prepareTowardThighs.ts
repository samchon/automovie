import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { PalmRests as SeatedHandsThighsPalmRests } from "../../seated-placement/seated-hands-thighs/PalmRests";
import type { Slides as SeatedHandsThighsSlides } from "../../seated-placement/seated-hands-thighs/Slides";
import { prepareClearThigh } from "../../seated-placement/seated-hands-thighs/prepareClearThigh";
import { prepareThighs as seatedHandsThighsPrepareThighs } from "../../seated-placement/seated-hands-thighs/prepareThighs";
import type { IToward } from "./IToward";
import { prepareFlattened } from "./prepareFlattened";
import { prepareResolved } from "./prepareResolved";
import { thighBones as seatedHandsThighBones } from "./thighBones";

/**
 * Share the input's resolved wrist frames and thigh surfaces in the call.
 * Parameter body: The body.
 * Parameter sides: The hands that rest on a thigh.
 * Parameter skin: The palms and thigh skin prepared once for the law.
 * Returns: From the posture, the ratio, the resolved bones when the caller
 * has them, and the slides, the posture with the hands moved toward the
 * thighs.
 */
export function prepareTowardThighs(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  skin?: SeatedHandsThighsPalmRests,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  prepared?: IAutoMovieResolvedBones,
  kept?: SeatedHandsThighsSlides,
) => IAutoMovieMotionHumanPosture {
  const thighs: ReturnType<typeof seatedHandsThighsPrepareThighs> =
    seatedHandsThighsPrepareThighs(body, sides, skin);
  const dry: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
    prepareResolved(body, seatedHandsThighBones(body, sides, false));
  const wet: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
    prepareResolved(body, seatedHandsThighBones(body, sides, true));
  const arms: IToward[] = sides.map(
    (side: AutoMovieHumanSide): IToward => ({
      side,
      hand:
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand,
      clear: prepareClearThigh(body, side),
    }),
  );
  const flatten: ReturnType<typeof prepareFlattened> = prepareFlattened(
    body,
    sides,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    prepared?: IAutoMovieResolvedBones,
    kept?: SeatedHandsThighsSlides,
  ): IAutoMovieMotionHumanPosture => {
    if (ratio <= 0 || sides.length === 0) return posture;
    const bones: IAutoMovieResolvedBones =
      prepared ?? (ratio < 1 ? wet : dry)(posture);
    const goals: IAutoMovieMotionHumanPosture["limbs"] = thighs(
      posture,
      bones,
      kept,
    );
    if (ratio >= 1)
      return flatten(
        { ...posture, limbs: { ...posture.limbs, ...goals } },
        1,
      );
    const shaped: IAutoMovieMotionHumanPosture = flatten(posture, ratio);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...posture.limbs,
    };
    for (const { side, hand, clear } of arms) {
      const goal: IAutoMovieHumanLimbGoal = (
        side === "left" ? goals.leftArm : goals.rightArm
      )!;
      const wrist: IAutoMovieResolvedBone = bones[hand]!;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        wrist.worldPosition,
        goal.point,
      )(ratio);
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          wrist.worldRotation,
          goal.rotation!,
        )(ratio);
      const placed: IAutoMovieHumanLimbGoal = {
        point: clear(shaped, bones, point, rotation),
        rotation,
        bend: goal.bend,
      };
      if (side === "left") limbs.leftArm = placed;
      else limbs.rightArm = placed;
    }
    return { ...shaped, limbs };
  };
}
