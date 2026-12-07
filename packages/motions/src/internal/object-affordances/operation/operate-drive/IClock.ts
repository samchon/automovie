import type { IAutoMovieMotionClock } from "@automovie/interface";

/**
 * The stroke instants and progress that the published drive reads.
 */
export type IClock = Pick<
  IAutoMovieMotionClock,
  "time" | "end" | "ratio"
>;
