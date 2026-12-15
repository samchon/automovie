import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import type { ITrajectoryArmGoalContext } from "./ITrajectoryArmGoalContext";
import type { TrajectoryArmGoalAfter } from "./TrajectoryArmGoalAfter";

/**
 * A plan whose arm goals are to be planned as one trajectory.
 */
export interface ITrajectoryArmGoalProps
  extends
    Omit<ITrajectoryArmGoalArm, "span">,
    Partial<Pick<IAutoMovieMotionHumanArmCarry.ICarry, TrajectoryArmGoalProps>> {
  /**
   * The action's context: its body, and the arms it is entered with, every
   * trajectory's rest where its arm states none (`IArm.rest`).
   */
  context: ITrajectoryArmGoalContext;

  /**
   * The law's plan, whose posture writes every traced arm's goal at every
   * second the trajectory reads.
   */
  plan: IAutoMovieMotionHumanActionPlan;

  /** Bind a multi-transport plan to the combined choice for a trial or playback. */
  prepareSelection?: (
    families: readonly IAutoMovieHumanLimbGoal.IFamily[],
    values: readonly (readonly number[])[],
  ) => IAutoMovieMotionHumanActionPlan;

  /**
   * The first span that changing a family can affect, counting the opening
   * span as zero. Earlier spans must have identical body, goals, contacts,
   * and boundary states under each such choice.
   */
  firstSpanForFamily?: (family: IAutoMovieHumanLimbGoal.IFamily) => number;

  /**
   * The trajectory's instants, seconds since the plan's start: the reach from
   * `start` to `ready`, the hold on the plan's goal to `relax`, the return to
   * `end`.
   */
  span: IAutoMovieMotionHumanArmPlanned.ISpan;

  /** Certify the laid route without optimising a rejected path. */
  certificateOnly?: boolean;

  /**
   * The arm's later transports, in order, each starting where the one before
   * ends: the reach from `start` to the plan's goal at `ready`, the hold on
   * it to `relax`, the return to `end`. Each is its own trajectory of this arm
   * alone, leaving from the arm the one before left; the members of the
   * first span alone (`rest`, `hold`, `held`, `with`, `together`, `beside`,
   * `base`, `perceived`, `tracked`) do not carry over. A later span can supply
   * its own hold seed, held object and planning group. Give each retimable
   * transport a distinct group so its solution stays on its own span.
   */
  transports?: readonly (IAutoMovieMotionHumanArmPlanned.ISpan &
    Pick<ITrajectoryArmGoalArm, "hold" | "held"> &
    Pick<ITrajectoryArmGoalProps, "together">)[];

  /**
   * The other arm, laid in the same trajectory as one trajectory problem: a
   * support hand, or the second hand on one implement (a two-handed blade, a
   * club, a bat, a putter), whose closing segments name each other in `grasp`
   * so the hands on the implement are its contact, not a collision. None when
   * absent.
   */
  with?: readonly ITrajectoryArmGoalArm[];

  /**
   * The law's plan without the traced arms' goals, for a goal that reads
   * another performer (a punch on a defender, a hand on a partner): the
   * trajectory is laid on its posture, so laying never evaluates the live goal
   * and the other performer is read only as each arm's `perceived` gives it,
   * under the reaction delay. `plan` itself when absent.
   */
  base?: IAutoMovieMotionHumanActionPlan;

  /**
   * What the arm does after its span: the plan's own goal again ("goal", the
   * default), fitted on the body as it moves on, or the angles its trajectory
   * ended with ("angles"), carried by the body, for a hand that holds what it
   * lifted while the body straightens under it.
   */
  after?: TrajectoryArmGoalAfter;
}

/**
 * The alternatives of `TrajectoryArmGoalProps`'s site.
 */
type TrajectoryArmGoalProps = "together" | "beside" | "pace";
