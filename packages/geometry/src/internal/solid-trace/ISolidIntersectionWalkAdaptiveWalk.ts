import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * One accepted adaptive walk round the loop, closed back at its start.
 */
export interface ISolidIntersectionWalkAdaptiveWalk {
  /*
   * Accepted world points from the seed, ending again at the seed, mm.
   */
  points: AutoMovieVector3Tuple[];

  /*
   * Accumulated chord distance at each point, from 0 to the loop's length, mm.
   */
  distances: number[];
}
