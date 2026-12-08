import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The world-Y component of velocity for a caller that needs height alone. It
 * uses the same affected-bone membership and cross/add grouping as velocity,
 * without forming its unused X/Z components or vector records.
 * Parameter moves: The bones the variable's motions move, null for every bone.
 * Parameter bone: The bone carrying the point.
 * Returns: The reader of the vertical metres per variable unit from the
 * completed coordinate motion and the world point, or positive zero when
 * unaffected.
 */
export function prepareHumanJacobianVelocityY(
  moves: IAutoMovieMotionHumanJacobian.IMotion["moves"],
  bone: AutoMovieHumanoidBone,
): (
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  point: IAutoMovieVector3,
) => number {
  if (moves !== null && !moves.includes(bone)) return (): number => 0;
  return (
    motion: IAutoMovieMotionHumanJacobian.IMotion,
    point: IAutoMovieVector3,
  ): number =>
    motion.linear.y +
    (motion.angular.z * point.x - motion.angular.x * point.z);
}
