import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";

/** A legged entity passing through keyed postures over its planted feet. */
export interface IAutoMovieMotionMovementLeggedPose
  extends IAutoMovieMotionLegged.IPose<string, string, string> {
  /** The keyed postures. */
  readonly type: "leggedPose";
}
