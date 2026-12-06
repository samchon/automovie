import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

/**
 * One arm a trajectory lays: its side, its rest, its span and the carry's own
 * per-arm members.
 */
export interface ITrajectoryArmGoalArm extends Partial<
  Pick<IAutoMovieMotionHumanArmCarry.ICarry, TrajectoryArmGoalArm>
> {
  /**
   * The arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The arm's angles a trajectory starting with the action leaves from, and the
   * arm from which the display's trajectory of the plan's own goal runs to a
   * trajectory that starts later, which leaves from where that one shows the arm
   * (`trajectoryArmGoalShownRests`); the arm as the action is entered when absent
   * (`humanArmAnglesAngles` of the entry pose), the rest every trajectory takes unless
   * its law states another.
   */
  rest?: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The arm's own instants, for an arm of `with` whose span differs; the
   * trajectory's `span` when absent. Arms laid together whose spans differ stay
   * one trajectory problem, each arm's site read on its own hold
   * (`humanArmPlannedPlanned`).
   */
  span?: IAutoMovieMotionHumanArmPlanned.ISpan;
}

/**
 * The alternatives of `TrajectoryArmGoalArm`'s site.
 */
type TrajectoryArmGoalArm =
  | "disc"
  | "skinDistance"
  | "grasp"
  | "perceived"
  | "tracked"
  | "on"
  | "hold"
  | "held";
