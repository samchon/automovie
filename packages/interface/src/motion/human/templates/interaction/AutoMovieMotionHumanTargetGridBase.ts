import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";
import type { IAutoMovieMotionHumanTargetGridBaseSource } from "./IAutoMovieMotionHumanTargetGridBaseSource";
import type { IAutoMovieMotionHumanTargetGridGrid } from "./IAutoMovieMotionHumanTargetGridGrid";

/**
 * A named place: a bare whole-place name, an untagged grid record, or a
 * tagged named or grid place.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type AutoMovieMotionHumanTargetGridBase =
  | IAutoMovieMotionHumanTarget.Name
  | IAutoMovieMotionHumanTargetGridGrid
  | IAutoMovieMotionHumanTargetGridBaseSource;
