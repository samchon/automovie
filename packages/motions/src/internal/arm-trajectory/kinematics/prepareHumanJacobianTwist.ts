import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JACOBIAN_ZERO } from "./HUMAN_JACOBIAN_ZERO";

/**
 * A segment's twist under a motion.
 * Parameter moves: The bones the variable's motions move, null for every bone.
 * Parameter bone: The segment's bone.
 * Returns: The reader of the segment's angular velocity and its origin's
 * linear velocity from the motion and the bone's origin, world metres; nought
 * when the motion does not move the bone.
 */
export function prepareHumanJacobianTwist(
  moves: IAutoMovieMotionHumanJacobian.IMotion["moves"],
  bone: AutoMovieHumanoidBone,
): (
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  origin: IAutoMovieVector3,
) => IAutoMovieMotionHumanJacobian.ITwist {
  if (moves !== null && !moves.includes(bone))
    return (): IAutoMovieMotionHumanJacobian.ITwist => ({
      angular: HUMAN_JACOBIAN_ZERO,
      linear: HUMAN_JACOBIAN_ZERO,
    });
  return (
    motion: IAutoMovieMotionHumanJacobian.IMotion,
    origin: IAutoMovieVector3,
  ): IAutoMovieMotionHumanJacobian.ITwist => ({
    angular: motion.angular,
    linear: AutoMovieEngineVector3.add(
      motion.linear,
      AutoMovieEngineVector3.cross(motion.angular, origin),
    ),
  });
}
