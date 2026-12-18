import type { IAutoMovieMotionHumanLimits } from "../human/law/IAutoMovieMotionHumanLimits";

/** Narrow the joint ranges every operation fits within over an interval. */
export interface IAutoMovieMotionHumanPartJointLimits<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "jointLimits";

  /** The narrowed ranges and their interval. */
  readonly props: Omit<IAutoMovieMotionHumanLimits.INarrow<Instant>, "phases">;
}
