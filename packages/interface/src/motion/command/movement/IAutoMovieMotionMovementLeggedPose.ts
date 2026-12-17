import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedBreath } from "../../entity/legged/IAutoMovieMotionLeggedBreath";

/** A legged entity passing through keyed postures over its planted feet. */
export interface IAutoMovieMotionMovementLeggedPose
  extends IAutoMovieMotionLegged.IPose<string, string, string> {
  /** The keyed postures. */
  readonly type: "leggedPose";

  /** Its breathing; none shown when absent. */
  readonly breath?: IAutoMovieMotionLeggedBreath;
}
