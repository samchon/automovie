import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanPartLimb } from "./IAutoMovieMotionHumanPartLimb";

/**
 * Settle from entry into a posture in a live frame, passing optional via points.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSettle<
  Instant extends string = string,
> {
  /** Bind the settle operation after timing succeeds. */
  readonly type: "settle";

  /** The target posture, live frame, via points and window without the clock. */
  readonly props: IAutoMovieMotionHumanPartSettle.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartSettle {
  export interface IProps<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanBase.ISettle<Instant>, "phases" | "posture"> {
    readonly posture: IAutoMovieMotionHumanPartLimb.IPosture;
  }
}
