import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/** Shift the feet over the declared shuffle interval. */
export interface IAutoMovieMotionHumanPartStepShuffle<
  Instant extends string = string,
> {
  /** Native operation selected by the declaration. */
  readonly type: "stepShuffle";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IShuffle<Instant>, "phases">;
}
