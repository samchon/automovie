import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./IHumanLimbBeneathGoal";
import { humanLimbBeneath } from "./humanLimbBeneath";
import { humanLimbBeneathGoal } from "./humanLimbBeneathGoal";

/*
 * The goal the parts beneath hold an arm at, at a second, in the world, its
 * elbow where they place it; the hand as they place it where none holds the arm.
 */
export function readHumanArmBeneath(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  read: (seconds: number) => IAutoMovieMotionHumanPosture,
  seconds: number,
): IAutoMovieHumanLimbGoal {
  const bones: IAutoMovieResolvedBones = poseBones(
    context.body,
    assembleHumanPosture(context.body, read(seconds)).pose,
  );
  const elbow: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!;
  const hand: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const beneath: IHumanLimbBeneath | undefined = humanLimbBeneath(
    context,
    `${side}Arm`,
    seconds,
  );
  const goal: IHumanLimbBeneathGoal | undefined =
    beneath === undefined
      ? undefined
      : humanLimbBeneathGoal(context, beneath, seconds);
  return {
    point: goal?.world ?? hand.worldPosition,
    rotation:
      goal === undefined
        ? hand.worldRotation
        : goal.frame === undefined
          ? goal.rotation
          : AutoMovieEngineQuaternion.multiply(
              goal.frame.rotation,
              goal.rotation,
            ),
    bend: elbow.worldPosition,
  };
}
