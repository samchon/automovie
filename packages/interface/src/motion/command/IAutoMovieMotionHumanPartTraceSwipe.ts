import type { IAutoMovieMotionHumanTrace } from "../human/templates/interaction/IAutoMovieMotionHumanTrace";

/** Move the index pad across a screen with optional approach and withdrawal. */
export interface IAutoMovieMotionHumanPartTraceSwipe<
  Instant extends string = string,
> {
  /** Bind this operation after its prerequisites have run. */
  readonly type: "traceSwipe";

  /** Live arguments on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanTrace.ISwipe<Instant>, "phases">;
}
