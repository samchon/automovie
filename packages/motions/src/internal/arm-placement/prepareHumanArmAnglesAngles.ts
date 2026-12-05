import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmAngles,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../../internal/arm-clearance/HumanArmClearance";

/*
 * An arm's joint angles and their reader: what an arm carried in joint space
 * holds and is written as (AutoMovieMotionHumanArmCarry,
 * AutoMovieMotionHumanArmPlanned), and what AutoMovieMotionHumanArm names.
 */

/**
 * An arm's joint angles read off a solved pose.
 * Parameter side: The arm.
 * Returns: The angles' reader, at a pose; a joint the pose does not carry reads
 * zero.
 */
export function prepareHumanArmAnglesAngles(
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanArmAngles.IAngles {
  const upperBone: AutoMovieHumanoidBone = `${side}UpperArm`;
  const lowerBone: AutoMovieHumanoidBone = `${side}LowerArm`;
  const handBone: AutoMovieHumanoidBone = `${side}Hand`;
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanArmAngles.IAngles => {
    let upper: IAutoMovieJointPose | undefined;
    let lower: IAutoMovieJointPose | undefined;
    let hand: IAutoMovieJointPose | undefined;
    const fingers: Partial<
      Record<AutoMovieHumanoidBone, readonly [number, number, number]>
    > = {};
    for (const joint of pose.joints) {
      if (joint.bone === upperBone && upper === undefined) upper = joint;
      if (joint.bone === lowerBone && lower === undefined) lower = joint;
      if (joint.bone === handBone && hand === undefined) hand = joint;
      if (
        HUMAN_ARM_CLEARANCE_DIGITS.test(joint.bone) &&
        joint.bone.startsWith(side)
      )
        fingers[joint.bone] = angles(joint);
    }
    return {
      upper: angles(upper),
      lower: angles(lower),
      hand: angles(hand),
      fingers,
    };
  };
}

/**
 * A joint's angles, zero for a joint the pose does not carry.
 */
function angles(
  joint: IAutoMovieJointPose | undefined,
): readonly [number, number, number] {
  return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
}
