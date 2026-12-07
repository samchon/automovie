import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { HUMAN_POSTURE_DIGITS } from "../hand-kinematics/HUMAN_POSTURE_DIGITS";

/** Carry the displayed finger closure of a shoe already fixed to the hand. */
export function retainWardrobeFootGrip(
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
  hand: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture {
  const heldBone = (bone: AutoMovieHumanoidBone): boolean =>
    bone.startsWith(hand) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone);
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  for (const bone of Object.keys(joints) as AutoMovieHumanoidBone[])
    if (heldBone(bone)) delete joints[bone];
  for (const { bone, flexion, abduction, twist } of pose.joints)
    if (heldBone(bone))
      joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  if (posture.digits === undefined) return { ...posture, joints };

  // A held digit follows the moving hand, including when the predecessor
  // posed it with a world-space target.
  const digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {
    ...posture.digits,
  };
  for (const digit of HUMAN_POSTURE_DIGITS)
    if (digit.startsWith(hand)) delete digits[digit];
  return { ...posture, joints, digits };
}
