import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const anchor: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[frame]]!;
  const hand: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    anchor.worldRotation,
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, anchor.worldPosition),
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
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, hand.worldRotation),
    ),
    elbow: local(
      bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition,
    ),
    reference: prepareHumanLimbReference(arm)(pose),
    digits,
  };
}
