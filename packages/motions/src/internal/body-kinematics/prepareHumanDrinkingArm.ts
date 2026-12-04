import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanLimbReference } from "../mobility-aids/crutches/prepareHumanLimbReference";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import type { HumanDrinkingArmSelectReference } from "../touch-placement/drinking/HumanDrinkingArmSelectReference";
import type { IHumanDrinkingArmObservation } from "../touch-placement/drinking/IHumanDrinkingArmObservation";
import { prepareDrinkingShoulder } from "../touch-placement/drinking/prepareDrinkingShoulder";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanTouchArmReference } from "../../internal/touch-placement/prepareHumanTouchArmReference";
import { prepareHumanTouchArmReferenceBoundedReference } from "../../internal/touch-placement/prepareHumanTouchArmReferenceBoundedReference";

/*
 * The arm the resolver fits for a goal, read on its displayed bones.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The stage of the posture the arm is solved on, with the pose of that
 * posture with this arm's goal left out where a search lends it
 * (`prepareHumanDrinkingArmRead`): then only the arm is fitted on it. Its
 * reader takes the arm's goal, whose rotation lays the vessel's axis; whether
 * the fit is held to the goal's own reference (`humanTouchArmReference`), as a
 * touch stroke holds it, or fitted on the posture alone; and the vessel's axis
 * in the hand's frame, whose reached direction the tilt measures against the
 * asked one, without which the tilt is how far the reached hand carries the
 * direction the goal stands on the world's up.
 */
export function prepareHumanDrinkingArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  base?: IAutoMoviePose,
) => (
  goal: IAutoMovieHumanLimbGoal,
  referred: boolean,
  axis?: IAutoMovieVector3,
  select?: HumanDrinkingArmSelectReference,
) => IHumanDrinkingArmObservation {
  const left: boolean = side === "left";
  const limb: "leftArm" | "rightArm" = left ? "leftArm" : "rightArm";
  const forearm: "leftLowerArm" | "rightLowerArm" = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const hand: number = left
    ? AutoMovieEngineBoneIndex.leftHand
    : AutoMovieEngineBoneIndex.rightHand;
  const requested: readonly AutoMovieHumanoidBone[] = left
    ? ["leftUpperArm", "leftLowerArm", "leftHand", "leftUpperLeg"]
    : ["rightUpperArm", "rightLowerArm", "rightHand", "rightUpperLeg"];
  const frames: IHumanPoseBones = preparePoseBones(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, requested);
  const fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    limb,
  );
  const measured: ReturnType<typeof prepareDrinkingShoulder> =
    prepareDrinkingShoulder(side);
  const referenced: ReturnType<typeof prepareHumanTouchArmReference> =
    prepareHumanTouchArmReference(body, side);
  const bounded: ReturnType<
    typeof prepareHumanTouchArmReferenceBoundedReference
  > = prepareHumanTouchArmReferenceBoundedReference(body, side);
  const reached: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(limb);
  const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles(side);
  const range: IAutoMovieAngleRange | null =
    AutoMovieEngineKinematics.getConstraint(
      forearm,
      readHumanBone(body, forearm)?.constraint ?? null,
    )?.twist ?? null;
  return (
    posture: IAutoMovieMotionHumanPosture,
    base?: IAutoMoviePose,
  ): ((
    goal: IAutoMovieHumanLimbGoal,
    referred: boolean,
    axis?: IAutoMovieVector3,
    select?: HumanDrinkingArmSelectReference,
  ) => IHumanDrinkingArmObservation) => {
    const only:
      | ((fitted: IAutoMovieHumanLimbGoal) => IAutoMoviePose)
      | undefined =
      base === undefined
        ? undefined
        : (fitted: IAutoMovieHumanLimbGoal): IAutoMoviePose =>
            fit(base, fitted, ["left", "right"]).pose;
    return (
      goal: IAutoMovieHumanLimbGoal,
      referred: boolean,
      axis?: IAutoMovieVector3,
      select?: HumanDrinkingArmSelectReference,
    ): IHumanDrinkingArmObservation => {
      const attached: IAutoMovieHumanLimbGoal = referred
        ? {
            ...goal,
            reference: referenced(posture, goal, only),
          }
        : goal;
      const pose: IAutoMoviePose =
        only !== undefined
          ? only(attached)
          : resolve({
              ...posture,
              limbs: left
                ? { ...posture.limbs, leftArm: attached }
                : { ...posture.limbs, rightArm: attached },
            }).pose;
      const bones: IAutoMovieResolvedBones = frames(pose);
      const shoulder: IAutoMovieMotionHumanDrinkingArm.IMeasuredResult =
        measured(bones, posture.yaw);
      const twist: number = angles(pose).lower[2];
      const arm: IHumanDrinkingArmObservation = {
        tilt:
          axis === undefined
            ? angle(bones[hand]!.worldRotation, goal)
            : degrees(
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.normalize(
                    AutoMovieEngineQuaternion.rotateVector(
                      bones[hand]!.worldRotation,
                      axis,
                    ),
                  ),
                  AutoMovieEngineVector3.normalize(
                    AutoMovieEngineQuaternion.rotateVector(
                      goal.rotation!,
                      axis,
                    ),
                  ),
                ),
              ),
        flexion: shoulder.flexion,
        abduction: shoulder.abduction,
        room:
          range === null
            ? Infinity
            : Math.min(twist - range.min, range.max - twist),
        twist,
      };
      // Only the independent-arm solve has the exact same dependency set as
      // the reference fit. Other postures keep their full reference solve.
      if (only !== undefined && !referred && select?.(arm))
        arm.reference = bounded(reached(pose));
      return arm;
    };
  };
}

/*
 * How far a reached hand carries the vessel's asked axis, degrees: the asked
 * rotation's axis is the up turned back by it, read again through the reached
 * rotation.
 */
function angle(
  reached: IAutoMovieQuaternion,
  goal: IAutoMovieHumanLimbGoal,
): number {
  const asked: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.normalize(goal.rotation!),
    ),
    { x: 0, y: 1, z: 0 },
  );
  return degrees(
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.normalize(reached),
        asked,
      ),
    ).y,
  );
}

/*
 * The angle whose cosine is given, clamped to [-1, 1], degrees.
 */
function degrees(cosine: number): number {
  return (Math.acos(Math.min(1, Math.max(-1, cosine))) * 180) / Math.PI;
}
