import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDrinkingArm,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { readHumanBone } from "../../body/internal/readHumanBone";
import { isHumanArmAlone } from "../../posture/internal/isHumanArmAlone";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanLimbReference } from "../../posture/internal/humanLimbReference";
import { fitHumanLimb } from "../../posture/internal/fitHumanLimb";
import { humanTouchArmReference } from "./humanTouchArmReference";
import { humanTouchArmReferenceBoundedReference } from "./humanTouchArmReferenceBoundedReference";
import type { HumanDrinkingArmSelectReference } from "./HumanDrinkingArmSelectReference";
import type { IHumanDrinkingArmObservation } from "./IHumanDrinkingArmObservation";

/*
 * The arm the resolver fits for a goal, read on its displayed bones.
 * Parameter body: The body.
 * Parameter posture: The posture the arm is solved on.
 * Parameter side: The hand.
 * Parameter goal: The arm's goal, whose rotation lays the vessel's axis.
 * Parameter referred: Whether the fit is held to the goal's own reference
 * (`humanTouchArmReference`), as a touch stroke holds it,
 * or fitted on the posture alone.
 * Parameter axis: The vessel's axis in the hand's frame, whose reached direction
 * the tilt measures against the asked one; without it the tilt is how far
 * the reached hand carries the direction the goal stands on the world's
 * up.
 * Parameter source: Optional same-body FK metadata borrowed through both actual
 * fits and final observation.
 * Parameter projection: Optional genuine same-body ROM projector borrowed by both
 * actual fits.
 * Parameter base: Optional pose of the posture with this arm's goal left out,
 * lent by a search over one posture (`prepareRead`); read only when this
 * arm is the last limb the posture's solve fits and fits alone, and then
 * only the arm is fitted on it.
 * Returns: The readings.
 */
export function readHumanDrinkingArm(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  goal: IAutoMovieHumanLimbGoal,
  referred: boolean,
  axis?: IAutoMovieVector3,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
  base?: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  select?: HumanDrinkingArmSelectReference,
): IHumanDrinkingArmObservation {
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const requested: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
      `${side}UpperLeg`,
    ]);
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  // The posture's limbs are fitted legs first and this arm last when the
  // other arm has no goal and no other limb's goal rides this arm; the
  // rest of the body is then the same for every goal tried on one
  // posture, so a search lends it posed once (`base`) and only the arm is
  // fitted on it, as the posture solve fits it. The referred fit's
  // reference is the same posture's solve of the unreferred goal, so it
  // is that one arm fit on the same base too.
  const lent:
    | ((posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose)
    | undefined = isHumanArmAlone(posture.limbs, side) ? base : undefined;
  const only:
    | ((fitted: IAutoMovieHumanLimbGoal) => IAutoMoviePose)
    | undefined =
    lent === undefined
      ? undefined
      : (fitted: IAutoMovieHumanLimbGoal): IAutoMoviePose =>
          fitHumanLimb(
            body,
            lent(posture),
            limb,
            fitted,
            ["left", "right"],
            undefined,
            undefined,
            resolution,
          ).pose;
  const attached: IAutoMovieHumanLimbGoal = referred
    ? {
        ...goal,
        reference: humanTouchArmReference(
          body,
          posture,
          side,
          goal,
          resolution,
          projection,
          only,
        ),
      }
    : goal;
  const pose: IAutoMoviePose =
    only !== undefined
      ? only(attached)
      : resolveHumanPosture(body, {
            ...posture,
            limbs: { ...posture.limbs, [limb]: attached },
          }, undefined, undefined, resolution, requested).pose;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    pose,
    resolution(),
    requested,
  );
  const shoulder: IAutoMovieMotionHumanDrinkingArm.IMeasuredResult = measured(
    bones,
    side,
    posture.yaw,
  );
  const twist: number =
    pose.joints.find(
      (j: IAutoMovieJointPose): boolean => j.bone === `${side}LowerArm`,
    )?.twist ?? 0;
  const range: IAutoMovieAngleRange | null =
    AutoMovieEngineKinematics.getConstraint(
      `${side}LowerArm`,
      readHumanBone(body, `${side}LowerArm`)?.constraint ?? null,
    )?.twist ?? null;
  const arm: IHumanDrinkingArmObservation = {
    tilt:
      axis === undefined
        ? angle(bones.get(`${side}Hand`)!.worldRotation, goal)
        : degrees(
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.normalize(
                AutoMovieEngineQuaternion.rotateVector(
                  bones.get(`${side}Hand`)!.worldRotation,
                  axis,
                ),
              ),
              AutoMovieEngineVector3.normalize(
                AutoMovieEngineQuaternion.rotateVector(goal.rotation!, axis),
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
    arm.reference = humanTouchArmReferenceBoundedReference(
      body,
      side,
      humanLimbReference(pose, limb),
    );
  return arm;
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
