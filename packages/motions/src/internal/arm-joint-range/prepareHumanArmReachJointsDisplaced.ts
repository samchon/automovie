import type { IAutoMovieJointPose } from "@automovie/interface";

import { HUMAN_ARM_REACH_JOINTS_HAND } from "./HUMAN_ARM_REACH_JOINTS_HAND";
import { HUMAN_ARM_REACH_JOINTS_LOWER } from "./HUMAN_ARM_REACH_JOINTS_LOWER";
import { HUMAN_ARM_REACH_JOINTS_UPPER } from "./HUMAN_ARM_REACH_JOINTS_UPPER";
import type { HumanArmReachJointsClamp } from "./HumanArmReachJointsClamp";
import type { HumanArmReachJointsPart } from "./HumanArmReachJointsPart";
import type { IHumanArmReachJointsClamps } from "./IHumanArmReachJointsClamps";
import type { IHumanArmReachJointsDisplaced } from "./IHumanArmReachJointsDisplaced";
import type { IHumanArmReachJointsFreeAngles } from "./IHumanArmReachJointsFreeAngles";

/**
 * Each joint axis's displacement by the rig's own clamp at the free angles:
 * the shoulder, the forearm with the wrist's distal twist, and the hand
 * without it, in that order, three axes each.
 * Parameter clamps: The joints' clamps.
 * Returns: The reader of the nine displacements, at the free angles.
 */
export function prepareHumanArmReachJointsDisplaced(
  clamps: IHumanArmReachJointsClamps,
): (free: IHumanArmReachJointsFreeAngles) => IHumanArmReachJointsDisplaced[] {
  const upper: ReturnType<typeof prepareJoint> = prepareJoint(
    "UpperArm",
    clamps.upper,
  );
  const lower: ReturnType<typeof prepareJoint> = prepareJoint(
    "LowerArm",
    clamps.lower,
  );
  const hand: ReturnType<typeof prepareJoint> = prepareJoint(
    "Hand",
    clamps.hand,
  );
  return (
    free: IHumanArmReachJointsFreeAngles,
  ): IHumanArmReachJointsDisplaced[] => {
    const effector: IAutoMovieJointPose = free.effector;
    return [
      ...upper({ ...free.upper, bone: HUMAN_ARM_REACH_JOINTS_UPPER }),
      ...lower({
        ...free.lower,
        bone: HUMAN_ARM_REACH_JOINTS_LOWER,
        twist: effector.twist ?? 0,
      }),
      ...hand({ ...effector, bone: HUMAN_ARM_REACH_JOINTS_HAND, twist: 0 }),
    ];
  };
}

/**
 * One joint's three axes' displacements by its clamp, at its angles in the
 * fit's frame; the joint is its bone without the side prefix.
 */
function prepareJoint(
  part: HumanArmReachJointsPart,
  clamp: HumanArmReachJointsClamp,
): (joint: IAutoMovieJointPose) => IHumanArmReachJointsDisplaced[] {
  return (joint: IAutoMovieJointPose): IHumanArmReachJointsDisplaced[] => {
    const clamped: IAutoMovieJointPose = clamp(joint);
    return [
      {
        part,
        axis: "flexion",
        degrees: Math.abs((joint.flexion ?? 0) - (clamped.flexion ?? 0)),
      },
      {
        part,
        axis: "abduction",
        degrees: Math.abs((joint.abduction ?? 0) - (clamped.abduction ?? 0)),
      },
      {
        part,
        axis: "twist",
        degrees: Math.abs((joint.twist ?? 0) - (clamped.twist ?? 0)),
      },
    ];
  };
}
