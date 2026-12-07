import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

/**
 * A choice of goals' families decided above the plans that read them: a plan
 * of several trajectories of one arm (`trajectoryArmGoal.transports`) chooses all
 * of its trajectories' families as one, a choice admitted only where every
 * trajectory is (a pinch's turn that leaves the palm grip no admitted turn is no
 * choice), and lays each trajectory at it. A plan whose every family it names
 * reads its goals at these values and searches none of them.
 */
export interface IHumanArmPlannedDecision {
  /**
   * The families decided.
   */
  families: readonly IAutoMovieHumanLimbGoal.IFamily[];

  /**
   * Each family's values, in the families' order.
   */
  values: readonly (readonly number[])[];

  /**
   * Whether this is a trial of the choice: each such plan admits its laid
   * trajectory by the admission its own search reads, or refuses, with no
   * solve.
   */
  trial: boolean;

  /** A laid route must pass its own certificate at the authored times. */
  certificateOnly?: boolean;

  /** The prepared arm and digits of an unchanged span in this placement. */
  transport?: {
    replay?: readonly IAutoMovieMotionHumanArmTrajectory.Played[];
    remember?: (
      played: readonly IAutoMovieMotionHumanArmTrajectory.Played[],
    ) => void;
  };
}
