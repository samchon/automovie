import type { IAutoMovieMotionHumanTargetGridGridPlace } from "./IAutoMovieMotionHumanTargetGridGridPlace";
import type { IAutoMovieMotionHumanTargetGridNamed } from "./IAutoMovieMotionHumanTargetGridNamed";

/**
 * A tagged named place: a whole-place name or three grid names.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanTargetGridBaseSource =
  | IAutoMovieMotionHumanTargetGridNamed
  | IAutoMovieMotionHumanTargetGridGridPlace;
