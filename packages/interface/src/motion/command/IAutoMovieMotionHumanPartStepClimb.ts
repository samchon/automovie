import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/** Climb a stair flight on the specified step clock. */
export interface IAutoMovieMotionHumanPartStepClimb<
  Instant extends string = string,
> {
  /** Bind this operation on its reached action. */
  readonly type: "stepClimb";

  /** Live arguments on the shared action clock. */
  readonly props: Omit<IAutoMovieMotionHumanStep.IClimb<Instant>, "phases">;
}
