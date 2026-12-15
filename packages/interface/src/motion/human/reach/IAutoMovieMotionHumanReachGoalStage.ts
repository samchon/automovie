import type { IAutoMovieMotionHumanEffectorGoal } from "../templates/interaction/IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";

/** A goal reached at an instant and held until another. */
export interface IAutoMovieMotionHumanReachGoalStage<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The variant's tag: `goal`. */
  type: "goal";
  /** The goal. */
  goal: IAutoMovieMotionHumanEffectorGoal;
  /** The instant the goal is reached. */
  start: Instant;
  /** The instant the limb leaves it; the next stage's opening when absent. */
  end?: Instant;
  /**
   * Whether the goal is a touch met exactly at `start`: one shared contact two
   * hands meet (a low five, a high five, a fist bump), or a ball the hand
   * pushes off. The arm planner meets the site to the touch's precision at
   * that instant (`IAutoMovieHumanLimbGoal.touch`, the defaults key
   * `contact.touch`) or refuses it, and the goal draws no endpoint scatter.
   * Met within the site's region, its endpoint scattered by skill, when
   * absent.
   */
  touch?: true;
  /** Require the placed wrist's point and attitude on a touch with fixed freedom. */
  fixedWrist?: true;
}
