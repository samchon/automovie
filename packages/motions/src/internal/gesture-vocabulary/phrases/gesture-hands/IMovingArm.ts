import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
} from "@automovie/interface";

/**
 * One moving hand with its arm at the entry and its arm at rest.
 */
export interface IMovingArm {
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The arm at the entry.
   */
  begin: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The arm at rest.
   */
  rest: IAutoMovieMotionHumanArmAngles.IAngles;
}
