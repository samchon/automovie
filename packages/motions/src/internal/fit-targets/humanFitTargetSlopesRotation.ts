import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Derivatives of -Log(goal current^-1), using the inverse right Jacobian of
 * SO(3) (Sola et al. 2018, arXiv:1812.01537, equation 117).
 * @param e The current target rotation error, in target-frame radians.
 * @param motions Relative angular velocities in that same frame, in variable
 * order.
 * @returns One full derivative vector per variable, before solved-unit
 * scaling.
 */
export function humanFitTargetSlopesRotation(
  e: IAutoMovieVector3,
  motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
): IAutoMovieVector3[] {
  if (motions.length === 0) return [];
  const angle: number = AutoMovieCoreVector3.length(e);
  const factor: number =
    angle < Number.EPSILON ** 0.25
      ? 1 / 12 + (angle * angle) / 720
      : 1 / (angle * angle) - 1 / (2 * angle * Math.tan(angle / 2));
  return motions.map(
    (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 => {
      const omega: IAutoMovieVector3 = motion.angular;
      const cross: IAutoMovieVector3 = AutoMovieCoreVector3.cross(e, omega);
      return AutoMovieCoreVector3.add(
        omega,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(cross, 0.5),
          AutoMovieCoreVector3.scale(
            AutoMovieCoreVector3.cross(e, cross),
            factor,
          ),
        ),
      );
    },
  );
}
