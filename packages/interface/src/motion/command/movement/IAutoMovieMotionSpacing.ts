import type { IAutoMovieMotionSpacingCoupled } from "./IAutoMovieMotionSpacingCoupled";
import type { IAutoMovieMotionSpacingDriven } from "./IAutoMovieMotionSpacingDriven";
import type { IAutoMovieMotionSpacingSteered } from "./IAutoMovieMotionSpacingSteered";

/** How the members of a group keep their spacing. */
export type IAutoMovieMotionSpacing =
  | IAutoMovieMotionSpacingCoupled
  | IAutoMovieMotionSpacingDriven
  | IAutoMovieMotionSpacingSteered;
