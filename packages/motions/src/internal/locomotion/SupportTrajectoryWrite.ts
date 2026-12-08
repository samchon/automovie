import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A writer of one foot onto its trajectory at a ratio in [0, 1] of the interval.
 */
export type SupportTrajectoryWrite = (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture;
