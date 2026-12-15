import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";
import type { IAutoMovieMotionHumanTargetGridBaseSource } from "./IAutoMovieMotionHumanTargetGridBaseSource";
import type { IAutoMovieMotionHumanTargetGridGrid } from "./IAutoMovieMotionHumanTargetGridGrid";

/**
 * A named place: a bare whole-place name, an untagged grid record, or a
 * tagged named or grid place.
 */
export type AutoMovieMotionHumanTargetGridBase =
  | IAutoMovieMotionHumanTarget.Name
  | IAutoMovieMotionHumanTargetGridGrid
  | IAutoMovieMotionHumanTargetGridBaseSource;
