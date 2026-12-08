import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The same shank geometry behind the rocker's reach screen.
 */

/**
 * Private measured prerequisites and one knee-circle calculation.
 */
export interface IWalkLegLeanGeometry {
  /**
   * The thigh and the shank end to end, metres.
   */
  span: number;

  /**
   * The shank's forward lean, degrees, for a hip, an ankle and their distance,
   * metres.
   */
  at: (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    distance: number,
  ) => number;
}
