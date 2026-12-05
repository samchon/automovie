import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The additional quantities of one displayed-body reading.
 */
export interface IHumanFitGoalsReading {
  /**
   * Included angles, radians, in goal order.
   */
  angles: number[];
  /**
   * Segmental centre, world metres; absent when not requested.
   */
  centre?: IAutoMovieVector3;
}
