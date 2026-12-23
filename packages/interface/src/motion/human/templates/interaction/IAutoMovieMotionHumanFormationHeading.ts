import type { IAutoMovieMotionHumanFormationAlongHeading } from "./IAutoMovieMotionHumanFormationAlongHeading";
import type { IAutoMovieMotionHumanFormationFixedHeading } from "./IAutoMovieMotionHumanFormationFixedHeading";

/**
 * A path frame's heading, tagged: along the path, or fixed.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanFormationHeading =
  | IAutoMovieMotionHumanFormationAlongHeading
  | IAutoMovieMotionHumanFormationFixedHeading;
