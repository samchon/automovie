import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One ear's target and share.
 */
export interface IEquineExpressionPoseEar {
  /**
   * The carriage's direction for the left ear, rest model space.
   */
  direction: IAutoMovieVector3;

  /**
   * The share shown, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  share: number;
}
