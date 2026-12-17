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
   * Velocity witness on the first axis or at the limiting probe, world metres.
   */
  a: IAutoMovieVector3;

  /**
   * Velocity witness on the second axis or at the limiting probe, world metres.
   */
  b: IAutoMovieVector3;

  /** Outward direction for the first body when both velocities use one probe. */
  normal?: IAutoMovieVector3;
}
