import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBearingBearerGrip,
  IAutoMovieMotionHumanBearingOwnGrip,
} from "@automovie/interface";

/**
 * What one bearer hand takes: a borne region, or a lock with the other
 * bearer's wrist or its own.
 */
export type Taken =
  | AutoMovieHumanoidRegion
  | IAutoMovieMotionHumanBearingBearerGrip
  | IAutoMovieMotionHumanBearingOwnGrip;
