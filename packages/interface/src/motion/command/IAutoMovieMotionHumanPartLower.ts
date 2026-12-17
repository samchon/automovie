import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Lower from standing so a palm reaches a low goal, then return upright. */
export interface IAutoMovieMotionHumanPartLower<
  Instant extends string = string,
> {
  /** Bind the lower operation after timing succeeds. */
  readonly type: "lower";

  /** The instants, low goal, hand, strategy and thigh brace without the clock. */
  readonly props: Omit<IAutoMovieMotionHumanBase.ILower<Instant>, "phases">;
}
