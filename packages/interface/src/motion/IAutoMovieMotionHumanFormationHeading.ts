import type { IAutoMovieMotionHumanFormationAlongHeading } from "./IAutoMovieMotionHumanFormationAlongHeading";
import type { IAutoMovieMotionHumanFormationFixedHeading } from "./IAutoMovieMotionHumanFormationFixedHeading";

/** A path frame's heading, tagged: along the path, or fixed. */
export type IAutoMovieMotionHumanFormationHeading =
  | IAutoMovieMotionHumanFormationAlongHeading
  | IAutoMovieMotionHumanFormationFixedHeading;
