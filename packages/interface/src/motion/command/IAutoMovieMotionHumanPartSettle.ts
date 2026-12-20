import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanPartLimb } from "./IAutoMovieMotionHumanPartLimb";

/** Settle from entry into a posture in a live frame, passing optional via points. */
export interface IAutoMovieMotionHumanPartSettle<
  Instant extends string = string,
> {
  /** Bind the settle operation after timing succeeds. */
  readonly type: "settle";

  /** The target posture, live frame, via points and window without the clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ISettle<Instant>, "phases" | "posture"> & {
    readonly posture: IAutoMovieMotionHumanPartLimb.IPosture;
  };
}
