import type { IAutoMovieMotionHumanTargetGridGridPlace } from "./IAutoMovieMotionHumanTargetGridGridPlace";
import type { IAutoMovieMotionHumanTargetGridNamed } from "./IAutoMovieMotionHumanTargetGridNamed";

/** A tagged named place: a whole-place name or three grid names. */
export type IAutoMovieMotionHumanTargetGridBaseSource =
  | IAutoMovieMotionHumanTargetGridNamed
  | IAutoMovieMotionHumanTargetGridGridPlace;
