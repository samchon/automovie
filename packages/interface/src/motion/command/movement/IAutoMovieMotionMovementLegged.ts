import type { IAutoMovieMotionGroundSource } from "../../IAutoMovieMotionGroundSource";
import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedAttention } from "../../entity/legged/IAutoMovieMotionLeggedAttention";
import type { IAutoMovieMotionLeggedBreath } from "../../entity/legged/IAutoMovieMotionLeggedBreath";
import type { IAutoMovieMotionLeggedFigure } from "../../entity/legged/IAutoMovieMotionLeggedFigure";
import type { IAutoMovieMotionLeggedFooting } from "../../entity/legged/IAutoMovieMotionLeggedFooting";
import type { IAutoMovieMotionLeggedLameness } from "../../entity/legged/IAutoMovieMotionLeggedLameness";
import type { IAutoMovieMotionLeggedPull } from "../../entity/legged/IAutoMovieMotionLeggedPull";
import type { IAutoMovieMotionLeggedTwitch } from "../../entity/legged/IAutoMovieMotionLeggedTwitch";
import type { IAutoMovieMotionTrajectory } from "../../trajectory/IAutoMovieMotionTrajectory";
import type { IAutoMovieMotionMovementFootfalls } from "./IAutoMovieMotionMovementFootfalls";
import type { IAutoMovieMotionMovementGait } from "./IAutoMovieMotionMovementGait";
import type { IAutoMovieMotionTrajectoryBeside } from "./IAutoMovieMotionTrajectoryBeside";
import type { IAutoMovieMotionTrajectoryHitched } from "./IAutoMovieMotionTrajectoryHitched";

/**
 * Movement on a rig or independent footfall timing.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export type IAutoMovieMotionMovementLegged =
  | IAutoMovieMotionMovementGait
  | IAutoMovieMotionMovementFootfalls;

export namespace IAutoMovieMotionMovementLegged {
  export interface ITravel
    extends
      Omit<IAutoMovieMotionLegged.IProps<string, string, string>, "trajectory" | "body">,
      Partial<
        Pick<
          IAutoMovieMotionLegged.IMove<string, string, string, string>,
          "neck" | "tail" | "lean"
        >
      > {
    /** Required when fitting feet to a placed support. */
    readonly ground?: IAutoMovieMotionGroundSource;

    /**
     * A gait needs a speed profile, a leader or a hitched team.
     *
     * Timed point samples alone do not supply a stride speed profile.
     */
    readonly trajectory:
      | IAutoMovieMotionTrajectory.ITrajectory
      | IAutoMovieMotionTrajectoryBeside
      | IAutoMovieMotionTrajectoryHitched;

    /** The limb it spares and how far its body shows it; sound when absent. */
    readonly lameness?: IAutoMovieMotionLeggedLameness;

    /** What it does over stretches of the gait; the plain gait when absent. */
    readonly figures?: readonly IAutoMovieMotionLeggedFigure[];

    /** What it turns to, in windows that do not overlap; nothing when absent. */
    readonly attention?: readonly IAutoMovieMotionLeggedAttention[];

    /** Its breathing; none shown when absent. */
    readonly breath?: IAutoMovieMotionLeggedBreath;

    /**
     * Yielding terrain, poles and extra swing height.
     *
     * Omission selects firm ground with no obstacles.
     */
    readonly footing?: IAutoMovieMotionLeggedFooting;

    /** The load it draws; none when absent. */
    readonly pull?: IAutoMovieMotionLeggedPull;

    /** Twitches of its skin, in any order; none when absent. */
    readonly twitches?: readonly IAutoMovieMotionLeggedTwitch[];
  }
}
