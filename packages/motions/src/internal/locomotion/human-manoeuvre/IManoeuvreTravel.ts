import type { IAutoMovieMotionHumanWalkParams } from "@automovie/interface";

export type IManoeuvreTravel = Pick<
  IAutoMovieMotionHumanWalkParams,
  "to" | "via" | "face" | "station"
>;
