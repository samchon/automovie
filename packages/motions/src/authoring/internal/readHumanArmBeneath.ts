import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./IHumanLimbBeneathGoal";
import { prepareHumanLimbBeneath } from "./humanLimbBeneath";

/*
 * The goal the parts beneath hold an arm at, in the world, its elbow where they
 * place it; the hand as they place it where none holds the arm.
 */
export function prepareReadHumanArmBeneath(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  read: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number) => IAutoMovieHumanLimbGoal {
  const body: IAutoMovieMotionHumanBody = context.body;
  const left: boolean = side === "left";
  const elbowIndex: number = left
    ? AutoMovieEngineBoneIndex.leftLowerArm
    : AutoMovieEngineBoneIndex.rightLowerArm;
  const handIndex: number = left
    ? AutoMovieEngineBoneIndex.leftHand
    : AutoMovieEngineBoneIndex.rightHand;
  const beneath: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, left ? "leftArm" : "rightArm");
  return (t: number): IAutoMovieHumanLimbGoal => {
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      assembleHumanPosture(body, read(t)).pose,
    );
    const elbow: IAutoMovieResolvedBone = bones[elbowIndex]!;
    const hand: IAutoMovieResolvedBone = bones[handIndex]!;
    const goal: IHumanLimbBeneathGoal | undefined = beneath(t)?.goal(t);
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
  };
}
