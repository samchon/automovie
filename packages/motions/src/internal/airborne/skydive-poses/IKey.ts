import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

/**
 * One key of the parachute landing fall.
 */
export interface IKey {
  /**
   * Ratio of the landing fall.
   */
  ratio: number;

  /**
   * The pose, its roll toward the left side; the right side mirrors it.
   */
  pose: IAutoMovieMotionHumanLieDown.IPose;
}
