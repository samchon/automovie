import type { IAutoMovieMotionHumanWalkParams } from "@automovie/interface";

/**
 * The travel fields a manoeuvre passes to each walker.
 */
export type IManoeuvreTravel = Pick<
  IAutoMovieMotionHumanWalkParams,
  "to" | "via" | "face" | "station"
>;
