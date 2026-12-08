import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The body at a time.
 * Parameter posture: The posture under the body.
 * Parameter t: Travel seconds.
 * Parameter along: The hips' place along the heading asked by a trajectory's solve.
 * Returns: The posture.
 */
export interface KneelWriter {
  (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    along?: number,
  ): IAutoMovieMotionHumanPosture;

  /** Read the foot phase once for the hip corrections at a single key. */
  prepare(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): (along: number) => IAutoMovieMotionHumanPosture;
}
