import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/** Step onto the destination foot targets. */
export interface IAutoMovieMotionHumanPartBoard<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "board";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IBoard<Instant>, "phases">;
}
