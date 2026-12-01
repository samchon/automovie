import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { humanLimbBeneath } from "./humanLimbBeneath";
import { readHumanBeneath } from "./readHumanBeneath";

/*
 * The posture beneath at one key second with the feet it stands on as planted
 * leg goals, for a fit that keeps them: each foot a part beneath closes on its
 * ankle then, or the entry plants.
 */
export function readHumanStance(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  const posture: IAutoMovieMotionHumanPosture = readHumanBeneath(
    context,
    seconds,
  );
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    context.body.poseResolution.resolveMap(
      assembleHumanPosture(context.body, posture).pose,
      undefined,
      FEET,
    );
  function goal(side: AutoMovieHumanSide): IAutoMovieHumanLimbGoal {
    const foot: IAutoMovieResolvedBone = bones.get(`${side}Foot`)!;
    return {
      point: foot.worldPosition,
      bend: bones.get(`${side}LowerLeg`)!.worldPosition,
      rotation: foot.worldRotation,
      planted: true,
    };
  }
  function stands(side: AutoMovieHumanSide): boolean {
    return (
      context.entry.feet[side].planted ||
      humanLimbBeneath(context, `${side}Leg`, seconds) !== undefined
    );
  }
  return {
    ...posture,
    limbs: {
      ...(stands("left") ? { leftLeg: goal("left") } : {}),
      ...(stands("right") ? { rightLeg: goal("right") } : {}),
    },
  };
}

/*
 * The knees and the feet.
 */
const FEET: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "leftLowerLeg",
  "leftFoot",
  "rightLowerLeg",
  "rightFoot",
]);
