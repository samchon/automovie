import type { IAutoMovieVector3 } from "@automovie/interface";

/** A shoulder-relative palm position in metres and its unnormalized facing. */
export interface IBallCourtHandTarget {
  /**
   * The hand's place from the shoulders' midpoint, metres.
   */
  offset: IAutoMovieVector3;

  /**
   * The palm's facing, unnormalised.
   */
  facing: IAutoMovieVector3;
}
