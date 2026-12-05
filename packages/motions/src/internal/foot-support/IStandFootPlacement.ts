import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A stance foot's placement at one ratio.
 */
export interface IStandFootPlacement
  extends IAutoMovieMotionHumanFoot.IPlacement {
  /**
   * The toes' flexion, degrees.
   */
  toes: number;

  /**
   * The bearing offset in the foot's frame, metres.
   */
  contact: IAutoMovieVector3;
}
