import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanQuantity } from "./IAutoMovieMotionHumanQuantity";

/** The hips dipping and rising again over planted feet, such as a boxer's bounce. */
export interface IAutoMovieMotionHumanBaseBounce<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The first dip starts. */
  start: Instant;

  /** The bounce ends. */
  end: Instant;

  /** Each dip below the held depth, as a share of that depth. */
  share: number | IAutoMovieMotionHumanQuantity;

  /** Dips per second. */
  rate: number | IAutoMovieMotionHumanQuantity;
}
