import type { IAutoMovieMotionHumanDanceFootKey } from "@automovie/interface";

/**
 * What a flight reads of a foot key.
 */
export type ITapDanceFlightsKey = Pick<
  IAutoMovieMotionHumanDanceFootKey,
  "time" | "leave" | "bears"
>;
