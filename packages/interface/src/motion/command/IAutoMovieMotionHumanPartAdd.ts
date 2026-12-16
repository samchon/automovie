import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanPose } from "../human/posture/IAutoMovieMotionHumanPose";

/** An additive joint pose over the local phase window. */
export interface IAutoMovieMotionHumanPartAdd<Instant extends string = string> {
  /** The operation that produces the part. */
  readonly type: "add";

  /** Bound uses to append to a successful live pose. */
  readonly defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];

  /** Arguments bound to the enclosing composition's clock. */
  readonly props: Omit<IAutoMovieMotionHumanPose.IAdd<Instant>, "phases">;
}
