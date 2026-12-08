import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The chosen release.
 */
export interface IRelease {
  /**
   * Seconds after the take-off.
   */
  release: number;

  /**
   * Seconds of flight to touchdown.
   */
  flight: number;

  /**
   * The touchdown's horizontal miss of the landing's centre, metres.
   */
  miss: number;

  /**
   * The hips at release, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * Their velocity at release, metres per second.
   */
  velocity: IAutoMovieVector3;
}
