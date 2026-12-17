import type { IAutoMovieMotionHumanTrace } from "../human/templates/interaction/IAutoMovieMotionHumanTrace";

/** Follow a path through the requested contact window. */
export interface IAutoMovieMotionHumanPartTraceAlong<
  Instant extends string = string,
> {
  /** Bind the native operation when this instruction is reached. */
  readonly type: "traceAlong";

  /** Live arguments resolved on the enclosing action clock. */
  readonly props: Omit<IAutoMovieMotionHumanTrace.IAlong<Instant>, "phases">;
}
