import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

/**
 * One physical lowering strategy selected by the automatic planner.
 */
export type AutoMovieBendStrategy = Exclude<
  IAutoMovieMotionHumanBend.Strategy,
  "auto"
>;
