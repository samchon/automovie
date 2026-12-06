import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/**
 * A span of one hand, with the grips that read it.
 */
export interface IHandSpan {
  /** The holder. */
  subject: string;

  /** The hand. */
  side: "left" | "right";

  /** The film second it starts. */
  start: number;

  /** The film second it ends, within the film. */
  end: number;

  /** Its grips. */
  grips: IAutoMovieMotionHumanPerformanceState.IGrip[];

  /** The unique prop indices whose occurrences share the span. */
  props: number[];
}
