import type { AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow, AutoMovieHumanoidRegion, IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { TrajectoryArmGoalLimb } from "../../arm-targeting/TrajectoryArmGoalLimb";

/**
 * The free arm's rest on the partner.
 */
export interface IDrape {
  /**
   * The draping arm.
   */
  side: AutoMovieHumanSide;

  /**
   * The arm's limb.
   */
  limb: TrajectoryArmGoalLimb;

  /**
   * The arm's hand part, as a contact names it.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /**
   * The hand's palm region.
   */
  palm: AutoMovieHumanoidRegion;

  /**
   * The partner's region the palm rests on.
   */
  region: AutoMovieHumanoidRegion;

  /**
   * The arm's goal at the plan's start, world metres, with its rests and
   * obstacles.
   */
  goal: IAutoMovieHumanLimbGoal;

  /**
   * The flat hand's finger joints the palm is placed with, clinical degrees.
   */
  fingers: IAutoMovieMotionHumanPosture["joints"];
}
