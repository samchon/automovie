import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";
import type { IAutoMoviePlacedContinuityMotionDelta } from "./IAutoMoviePlacedContinuityMotionDelta";

/** The success variant of `IResult`. */
export interface IAutoMoviePlacedContinuityResultChecked {
  /** The pair was checked; `violations` holds any findings. */
  readonly success: true;

  /** Finds malformed required facts or a known expectation violation. */
  readonly violations: readonly IAutoMovieConstraintViolation[];

  /**
   * Available on valid continuous endpoint pairs, including those with no
   * supplied limits.
   */
  readonly motion?: IAutoMoviePlacedContinuityMotionDelta;
}
