import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * One hand read at a second: the hand's request on the stroke's goal and the
 * fingers' joints.
 */
export interface IHandRead {
  /**
   * The hand's request on the stroke's goal.
   */
  request: IAutoMovieMotionHumanArmTarget.ISided;

  /**
   * The fingers' clinical angles, degrees.
   */
  fingers: IAutoMovieMotionHumanPosture["joints"];
}
