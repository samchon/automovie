import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A digit goal carried from a bone's posed frame into the world
 * (`carryHumanDigitGoal`).
 */
export interface IHumanDigitCarried {
  /**
   * The digit contact point placed in world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The rotated world normal when the goal specifies one.
   */
  normal?: IAutoMovieVector3;
}
