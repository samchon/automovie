import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A drawn bar's two ends, model space.
 */
export interface IQuadrupedScapulaBar {
  /**
   * The upper end, the joint origin.
   */
  from: IAutoMovieVector3;
  /**
   * The lower end.
   */
  to: IAutoMovieVector3;
}
