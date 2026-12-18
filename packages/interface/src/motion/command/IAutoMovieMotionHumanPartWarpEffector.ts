import type { IAutoMovieMotionHumanWarp } from "../human/timing/IAutoMovieMotionHumanWarp";

/** Align the path one hand or foot takes in the parts beneath to a target. */
export interface IAutoMovieMotionHumanPartWarpEffector<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "warpEffector";

  /** The effector, the target, the window and the axes to align. */
  readonly props: Omit<IAutoMovieMotionHumanWarp.IEffector<Instant>, "phases">;
}
