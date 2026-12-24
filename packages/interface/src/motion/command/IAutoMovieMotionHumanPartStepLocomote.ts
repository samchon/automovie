import type { IAutoMovieMotionGroundSource } from "../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionHumanStep } from "../human/foot/IAutoMovieMotionHumanStep";

/**
 * Fit steps to an admitted travel window and retain any playable stance on refusal.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStepLocomote<
  Instant extends string = string,
> {
  /** Fit the requested gait on the reached action. */
  readonly type: "stepLocomote";

  /** Route and gait arguments, including the opening and closing instants. */
  readonly props: IAutoMovieMotionHumanPartStepLocomote.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartStepLocomote {
  export interface IProps<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanStep.ILocomote<Instant>, "phases" | "ground"> {
    /** Omit to use the support of this placement. Refuse an unavailable surface. */
    readonly ground?: IAutoMovieMotionGroundSource;
  }
}
