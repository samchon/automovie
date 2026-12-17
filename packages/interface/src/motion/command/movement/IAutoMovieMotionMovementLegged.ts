import type { IAutoMovieMotionLegged } from "../../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionLeggedBreath } from "../../entity/legged/IAutoMovieMotionLeggedBreath";
import type { IAutoMovieMotionLeggedFigure } from "../../entity/legged/IAutoMovieMotionLeggedFigure";
import type { IAutoMovieMotionTrajectoryBeside } from "./IAutoMovieMotionTrajectoryBeside";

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

  /** The trajectory its root follows, or its place beside a leader. */
  readonly trajectory:
    | IAutoMovieMotionLegged.IProps["trajectory"]
    | IAutoMovieMotionTrajectoryBeside;

  /**
   * The share of its sound load a limb still bears, by effector, for a lame
   * animal. The head and the stances answer to it. Sound when absent.
   */
  readonly bears?: Readonly<Record<string, number>>;

  /** What it does over stretches of the gait; the plain gait when absent. */
  readonly figures?: readonly IAutoMovieMotionLeggedFigure[];

  /** Its breathing; none shown when absent. */
  readonly breath?: IAutoMovieMotionLeggedBreath;
}
