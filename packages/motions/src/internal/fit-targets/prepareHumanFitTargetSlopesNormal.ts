import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Derivatives of the least turn between the goal and effector normals:
 * differentiate atan2 of cross length and dot, and its turn axis together.
 * @param goal The requested local effector and goal-frame normal directions.
 * @returns The reader of the full normal-error derivative vectors, before
 * transverse projection and solved-unit scaling, from the current effector
 * rotation in the target frame and the relative angular velocities in that
 * frame, in variable order.
 * For an antiparallel starting normal when a derivative is
 * requested.
 */
export function prepareHumanFitTargetSlopesNormal(
  goal: NonNullable<IAutoMovieMotionHumanBodyFitTypes.ITarget["normal"]>,
): (
  rotation: IAutoMovieQuaternion,
  motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
) => IAutoMovieVector3[] {
  const w: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(goal.world);
  const local: IAutoMovieVector3 = goal.local;
  return (
    rotation: IAutoMovieQuaternion,
    motions: readonly IAutoMovieMotionHumanJacobian.ITwist[],
  ): IAutoMovieVector3[] => {
    if (motions.length === 0) return [];
    const n: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(rotation, local),
    );
    const c: IAutoMovieVector3 = AutoMovieCoreVector3.cross(w, n);
    const sine: number = AutoMovieCoreVector3.length(c);
    const cosine: number = AutoMovieCoreVector3.dot(w, n);
    if (sine < SMALL) {
      if (cosine < 0)
        throw new Error(
          "A planar-normal fit needs a non-antiparallel starting normal",
        );
      return motions.map(
        (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 =>
          AutoMovieCoreVector3.subtract(
            motion.angular,
            AutoMovieCoreVector3.scale(
              w,
              AutoMovieCoreVector3.dot(w, motion.angular),
            ),
          ),
      );
    }
    const angle: number = Math.atan2(sine, cosine);
    return motions.map(
      (motion: IAutoMovieMotionHumanJacobian.ITwist): IAutoMovieVector3 => {
        const dn: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
          motion.angular,
          n,
        );
        const dc: IAutoMovieVector3 = AutoMovieCoreVector3.cross(w, dn);
        const ds: number = AutoMovieCoreVector3.dot(c, dc) / sine;
        const dt: number = cosine * ds - sine * AutoMovieCoreVector3.dot(w, dn);
        return AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(dc, angle / sine),
          AutoMovieCoreVector3.scale(
            c,
            dt / sine - (angle * ds) / (sine * sine),
          ),
        );
      },
    );
  };
}

/**
 * The sine under which the two normals are read as parallel.
 */
const SMALL: number = Math.sqrt(Number.EPSILON);
