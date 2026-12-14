import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../action-channels/motionHumanChannel";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanLimbReference } from "../../mobility-aids/crutches/prepareHumanLimbReference";

/**
 * A holding arm in a bone's frame, with the grasp its hand keeps.
 */
export function captured(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  frame: AutoMovieHumanoidBone,
  pose: IAutoMoviePose,
): IAutoMovieMotionHumanSegment.ICarry {
  const arm: AutoMovieHumanLimb = `${side}Arm`;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    frame,
    `${side}Hand`,
    `${side}LowerArm`,
  ])(pose);
  const anchor: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[frame]]!;
  const hand: IAutoMovieResolvedBone =
    bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    anchor.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(point, anchor.worldPosition),
    );
  }
  const digits: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    if (motionHumanChannel(joint.bone) === `${side}Hand`)
      digits[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return {
    frame,
    position: local(hand.worldPosition),
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(inverse, hand.worldRotation),
    ),
    elbow: local(
      bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!.worldPosition,
    ),
    reference: prepareHumanLimbReference(arm)(pose),
    digits,
  };
}
