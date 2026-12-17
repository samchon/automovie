import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/** Step over the named obstacle on the bound clock. */
export interface IAutoMovieMotionHumanPartStepOver<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "stepOver";

  /** Live arguments consumed only after the prerequisites succeed. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IOver<Instant>, "phases">;
}
