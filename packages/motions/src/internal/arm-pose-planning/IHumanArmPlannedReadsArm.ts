import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmPlanned,
} from "@automovie/interface";

/**
 * One planned arm as its readings take it: the arm and the place of its
 * goal's family among the families the plan chooses the values of.
 */
export interface IHumanArmPlannedReadsArm {
  /**
   * The arm.
   */
  carry: IAutoMovieMotionHumanArmPlanned.IPlanned;

  /**
   * The place of its goal's family among the chosen families; -1 where its
   * goal has none, or no family is chosen.
   */
  place: number;

  /** The candidate that can become this arm's selected goal. */
  choice?: IAutoMovieHumanLimbGoal.Choice;
}
