import type { IAutoMovieMotionHumanPose } from "../human/posture/IAutoMovieMotionHumanPose";

/** An additive joint pose over the local phase window. */
export interface IAutoMovieMotionHumanPartAdd<Instant extends string = string> {
  /** The operation that produces the part. */
  readonly type: "add";

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanPose.IAdd<Instant>, "phases">;
}
