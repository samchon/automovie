import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One phalanx capsule of a candidate's displayed hand.
 */
export interface IPhalanx {
  /**
   * Proximal world point, metres.
   */
  from: IAutoMovieVector3;

  /**
   * Distal world point, metres.
   */
  to: IAutoMovieVector3;

  /**
   * Capsule radius, metres.
   */
  radius: number;
}
