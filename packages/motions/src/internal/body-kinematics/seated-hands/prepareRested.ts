import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { PalmRests as SeatedHandsThighsPalmRests } from "../../seated-placement/seated-hands-thighs/PalmRests";
import type { Slides as SeatedHandsThighsSlides } from "../../seated-placement/seated-hands-thighs/Slides";
import { legsOnly as seatedHandsLegsOnly } from "./legsOnly";
import { prepareArms as seatedHandsPrepareArms } from "./prepareArms";
import { prepareResolved } from "./prepareResolved";
import { prepareRestGoals } from "./prepareRestGoals";
import { prepareTowardThighs } from "./prepareTowardThighs";
import { thighBones as seatedHandsThighBones } from "./thighBones";

/*
 * Seated hand placements on the thighs and armrests. A placement invocation
 * owns its resolved bones so its target and hanging origin share one solve.
 * Every current joint and relevant goal is still admitted and fitted.
 */

/**
 * Rest each hand on its armrest when supplied, otherwise on its thigh. Inputs
 * contain placed legs and directly authored hanging arms; the ratio is zero
 * hanging to one bearing, and armrest coordinates are world metres. A palm
 * on a thigh keeps the given slide along it where one is given
 * (`seatedHandsThighs.prepareEntered`), and reads the flat palm and the thigh
 * skin prepared once for the caller's law where given (`prepareSeatedPalms`).
 * Parameter body: The body.
 * Parameter rests: The seat's armrests, world metres; none when absent.
 * Parameter yaw: The seat's heading, degrees.
 * Parameter palms: The flat palms and the thigh skin prepared once for the
 * caller's law.
 * Returns: From the posture, the ratio and the slides, the posture with arm
 * goals, or unchanged at 0; a hand on an armrest bears once it is down.
 */
export function prepareRested(
  body: IAutoMovieMotionHumanBody,
  rests: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> | undefined,
  yaw: number,
  palms?: SeatedHandsThighsPalmRests,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  kept?: SeatedHandsThighsSlides,
) => IAutoMovieMotionHumanPosture {
  if (
    rests === undefined ||
    (rests.left === undefined && rests.right === undefined)
  ) {
    const arms: ReturnType<typeof seatedHandsPrepareArms> = seatedHandsPrepareArms(
      body,
      palms,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      kept?: SeatedHandsThighsSlides,
    ): IAutoMovieMotionHumanPosture =>
      ratio <= 0 ? posture : arms(posture, ratio, kept);
  }
  // The hands that rest on a thigh are the ones with no armrest.
  const sides: readonly AutoMovieHumanSide[] = [
    ...(rests.left === undefined ? (["left"] as const) : []),
    ...(rests.right === undefined ? (["right"] as const) : []),
  ];
  const toward: ReturnType<typeof prepareTowardThighs> =
    prepareTowardThighs(body, sides, palms);
  const goals: ReturnType<typeof prepareRestGoals> = prepareRestGoals(
    body,
    rests,
    yaw,
  );
  // The bones the thighs need, and the hands an armrest takes.
  const withRests: (wrists: boolean) => AutoMovieHumanoidBone[] = (
    wrists: boolean,
  ): AutoMovieHumanoidBone[] => [
    ...seatedHandsThighBones(body, sides, wrists),
    ...(rests.left === undefined ? [] : (["leftHand"] as const)),
    ...(rests.right === undefined ? [] : (["rightHand"] as const)),
  ];
  const dry: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
    prepareResolved(body, withRests(false));
  const wet: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones =
    prepareResolved(body, withRests(true));
  // The hanging origins are read with the leg goals alone.
  const hanging: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieResolvedBones = prepareResolved(body, undefined);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
    kept?: SeatedHandsThighsSlides,
  ): IAutoMovieMotionHumanPosture => {
    if (ratio <= 0) return posture;
    if (
      posture.limbs.leftArm === undefined &&
      posture.limbs.rightArm === undefined
    ) {
      const bones: IAutoMovieResolvedBones = (ratio < 1 ? wet : dry)(posture);
      return goals(toward(posture, ratio, bones, kept), ratio, bones);
    }
    const placed: IAutoMovieMotionHumanPosture = toward(
      posture,
      ratio,
      undefined,
      kept,
    );
    return goals(
      placed,
      ratio,
      hanging({ ...placed, limbs: seatedHandsLegsOnly(placed) }),
    );
  };
}
