import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Consecutive grade vertices and the length of their usable rise.
 */
export interface ITerrainGradeSegment {
  /**
   * Endpoints in world metres.
   */
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;

  /**
   * Length and landing lengths in plan metres.
   */
  length: number;
  fromLanding: number;
  toLanding: number;
}
