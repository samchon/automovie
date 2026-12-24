import type { IAutoMovieCompilerReference } from "../../../compiler";
import type { IAutoMovieMotionGroundSource } from "../../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedAttention } from "../../entity/legged/IAutoMovieMotionLeggedAttention";
import type { IAutoMovieMotionLeggedBreath } from "../../entity/legged/IAutoMovieMotionLeggedBreath";
import type { IAutoMovieMotionLeggedTwitch } from "../../entity/legged/IAutoMovieMotionLeggedTwitch";
import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";

/**
 * A legged entity passing through keyed postures over its planted feet.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionMovementLeggedPose extends Omit<
  IAutoMovieMotionLegged.IPose<string, string, string>,
  "entity" | "ground" | "trajectory" | "body"
> {
  /** The compiler resolves the animal's dimensions and mass from this model. */
  readonly model: IAutoMovieCompilerReference<"model" | "supplied-model">;
  readonly body?: never;
  /** Path of a moving support. Omit for a stationary support. */
  readonly trajectory?: IAutoMovieMotionTrajectory.ITrajectory;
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
