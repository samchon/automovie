import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionGroundSource } from "../../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedAttention } from "../../entity/legged/IAutoMovieMotionLeggedAttention";
import type { IAutoMovieMotionLeggedBreath } from "../../entity/legged/IAutoMovieMotionLeggedBreath";
import type { IAutoMovieMotionLeggedTwitch } from "../../entity/legged/IAutoMovieMotionLeggedTwitch";

/** A legged entity passing through keyed postures over its planted feet. */
export interface IAutoMovieMotionMovementLeggedPose
  extends Omit<IAutoMovieMotionLegged.IPose<string, string, string>, "entity" | "ground"> {
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  readonly ground: IAutoMovieMotionGroundSource;
  /** The keyed postures. */
  readonly type: "leggedPose";

  /** What it turns to, in windows that do not overlap; nothing when absent. */
  readonly attention?: readonly IAutoMovieMotionLeggedAttention[];

  /** Its breathing; none shown when absent. */
  readonly breath?: IAutoMovieMotionLeggedBreath;

  /** Twitches of its skin, in any order; none when absent. */
  readonly twitches?: readonly IAutoMovieMotionLeggedTwitch[];
}
