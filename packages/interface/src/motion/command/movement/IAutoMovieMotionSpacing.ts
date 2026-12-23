import type { IAutoMovieMotionSpacingAdvancing } from "./IAutoMovieMotionSpacingAdvancing";
import type { IAutoMovieMotionSpacingAvoiding } from "./IAutoMovieMotionSpacingAvoiding";
import type { IAutoMovieMotionSpacingCoupled } from "./IAutoMovieMotionSpacingCoupled";
import type { IAutoMovieMotionSpacingDriven } from "./IAutoMovieMotionSpacingDriven";
import type { IAutoMovieMotionSpacingReforming } from "./IAutoMovieMotionSpacingReforming";
import type { IAutoMovieMotionSpacingSteered } from "./IAutoMovieMotionSpacingSteered";

/**
 * How the members of a group keep their spacing.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export type IAutoMovieMotionSpacing =
  | IAutoMovieMotionSpacingAdvancing
  | IAutoMovieMotionSpacingAvoiding
  | IAutoMovieMotionSpacingCoupled
  | IAutoMovieMotionSpacingDriven
  | IAutoMovieMotionSpacingReforming
  | IAutoMovieMotionSpacingSteered;
