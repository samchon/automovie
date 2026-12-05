import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A pair's reading at one posture.
 */
export interface IHumanFitPairsGap {
  /**
   * The distance between the two surfaces, metres; negative where they
   * overlap.
   */
  distance: number;

  /**
   * The closest point on the first capsule's axis, world metres.
   */
  a: IAutoMovieVector3;

  /**
   * The closest point on the second capsule's axis, world metres.
   */
  b: IAutoMovieVector3;
}
