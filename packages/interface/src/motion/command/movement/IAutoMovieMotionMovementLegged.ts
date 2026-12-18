import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedAttention } from "../../entity/legged/IAutoMovieMotionLeggedAttention";
import type { IAutoMovieMotionLeggedBreath } from "../../entity/legged/IAutoMovieMotionLeggedBreath";
import type { IAutoMovieMotionLeggedFigure } from "../../entity/legged/IAutoMovieMotionLeggedFigure";
import type { IAutoMovieMotionLeggedFooting } from "../../entity/legged/IAutoMovieMotionLeggedFooting";
import type { IAutoMovieMotionLeggedLameness } from "../../entity/legged/IAutoMovieMotionLeggedLameness";
import type { IAutoMovieMotionLeggedPull } from "../../entity/legged/IAutoMovieMotionLeggedPull";
import type { IAutoMovieMotionLeggedTwitch } from "../../entity/legged/IAutoMovieMotionLeggedTwitch";
import type { IAutoMovieMotionTrajectoryBeside } from "./IAutoMovieMotionTrajectoryBeside";
import type { IAutoMovieMotionTrajectoryHitched } from "./IAutoMovieMotionTrajectoryHitched";

/**
 * A gait along a trajectory. With an entity the body stands on its planted
 * feet. Without one the footfalls alone are planned.
 */
export interface IAutoMovieMotionMovementLegged
  extends
    Omit<IAutoMovieMotionLegged.IProps<string, string, string>, "trajectory">,
    Partial<
      Pick<
        IAutoMovieMotionLegged.IMove<string, string, string, string>,
        "entity" | "neck" | "tail" | "lean" | "ground"
      >
    > {
  /** The walking, trotting or running entity. */
  readonly type: "legged";

  /**
   * The trajectory its root follows, or its place beside a leader or in a
   * hitched team.
   */
  readonly trajectory:
    | IAutoMovieMotionLegged.IProps["trajectory"]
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
   * Ground that gives way under its feet, poles its swing clears and extra
   * swing height; firm and clear when absent.
   */
  readonly footing?: IAutoMovieMotionLeggedFooting;

  /** The load it draws; none when absent. */
  readonly pull?: IAutoMovieMotionLeggedPull;

  /** Twitches of its skin, in any order; none when absent. */
  readonly twitches?: readonly IAutoMovieMotionLeggedTwitch[];
}
