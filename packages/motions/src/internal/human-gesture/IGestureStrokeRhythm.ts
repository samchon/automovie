import type { IAutoMovieMotionHumanTiming } from "@automovie/interface";

/**
 * A gesture kind's rhythm: how many stroke cycles it makes and over what span.
 */
export interface IGestureStrokeRhythm {
  /** The stroke cycles. */
  cycles: number;

  /** The span the cycles take. */
  period: IAutoMovieMotionHumanTiming.Span;
}
