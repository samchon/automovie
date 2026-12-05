import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JACOBIAN_ZERO } from "./HUMAN_JACOBIAN_ZERO";

/**
 * A point's velocity under a motion: a column of its point Jacobian.
 * Parameter moves: The bones the variable's motions move, null for every bone.
 * Parameter bone: The bone the point rides on.
 * Returns: The reader of the velocity from the motion and the point, world
 * metres: metres per the variable's unit; nought when the motion does not
 * move the bone.
 */
export function prepareHumanJacobianVelocity(
  moves: IAutoMovieMotionHumanJacobian.IMotion["moves"],
  bone: AutoMovieHumanoidBone,
): (
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  point: IAutoMovieVector3,
) => IAutoMovieVector3 {
  if (moves !== null && !moves.includes(bone))
    return (): IAutoMovieVector3 => HUMAN_JACOBIAN_ZERO;
  return (
    motion: IAutoMovieMotionHumanJacobian.IMotion,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      motion.linear,
      AutoMovieEngineVector3.cross(motion.angular, point),
    );
}
