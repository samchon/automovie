import type { IAutoMovieJointPose } from "@automovie/interface";
import { HUMAN_ARM_REACH_JOINTS_HAND } from "./HUMAN_ARM_REACH_JOINTS_HAND";
import { HUMAN_ARM_REACH_JOINTS_LOWER } from "./HUMAN_ARM_REACH_JOINTS_LOWER";
import { HUMAN_ARM_REACH_JOINTS_UPPER } from "./HUMAN_ARM_REACH_JOINTS_UPPER";
import type { HumanArmReachJointsAxis } from "./HumanArmReachJointsAxis";
import type { HumanArmReachJointsClamp } from "./HumanArmReachJointsClamp";
import type { HumanArmReachJointsPart } from "./HumanArmReachJointsPart";
import type { IHumanArmReachJointsClamps } from "./IHumanArmReachJointsClamps";
import type { IHumanArmReachJointsDisplaced } from "./IHumanArmReachJointsDisplaced";
import type { IHumanArmReachJointsFreeAngles } from "./IHumanArmReachJointsFreeAngles";

/*
 * Each joint axis's displacement by the rig's own clamp at the free angles:
 * the shoulder, the forearm with the wrist's distal twist, and the hand
 * without it, in that order, three axes each.
 * Parameter free: The free angles.
 * Parameter clamps: The joints' clamps.
 * Returns: The nine displacements.
 */
export function humanArmReachJointsDisplaced(free: IHumanArmReachJointsFreeAngles, clamps: IHumanArmReachJointsClamps): IHumanArmReachJointsDisplaced[] {
  const effector: IAutoMovieJointPose = free.effector;
  const joints: readonly IJoint[] = [
    {
      part: "UpperArm",
      joint: { ...free.upper, bone: HUMAN_ARM_REACH_JOINTS_UPPER },
      clamp: clamps.upper,
    },
    {
      part: "LowerArm",
      joint: { ...free.lower, bone: HUMAN_ARM_REACH_JOINTS_LOWER, twist: effector.twist ?? 0 },
      clamp: clamps.lower,
    },
    {
      part: "Hand",
      joint: { ...effector, bone: HUMAN_ARM_REACH_JOINTS_HAND, twist: 0 },
      clamp: clamps.hand,
    },
  ];
  const out: IHumanArmReachJointsDisplaced[] = [];
  for (const { part, joint, clamp } of joints) {
    const clamped: IAutoMovieJointPose = clamp(joint);
    for (const axis of AXES)
      out.push({
        part,
        axis,
        degrees: Math.abs((joint[axis] ?? 0) - (clamped[axis] ?? 0)),
      });
  }
  return out;
}

/*
 * One joint of the arm at the free angles, with its clamp.
 */
interface IJoint {
  /*
   * The joint, its bone without the side prefix.
   */
  part: HumanArmReachJointsPart;

  /*
   * Its angles, in the fit's frame.
   */
  joint: IAutoMovieJointPose;

  /*
   * Its clamp.
   */
  clamp: HumanArmReachJointsClamp;
}

/*
 * A joint's three clinical axes.
 */
const AXES: readonly HumanArmReachJointsAxis[] = ["flexion", "abduction", "twist"];
