import type { IAutoMovieVector3 } from "@automovie/interface";

/** One straight stretch of a route. */
export interface IGaitLeg {
  /** Where the middle between both soles arrives. */
  to: IAutoMovieVector3;

  /**
   * The heading the body faces at a station of the leg, degrees about +Y from
   * +Z. Along the leg when absent.
   */
  facing?: (station: IAutoMovieVector3) => number;

  /**
   * Whether the floor rises or falls evenly along the leg, to a level landing at
   * its end. Every footprint lies at the end's height when absent.
   */
  slope?: boolean;

  /** Metres that a body on the leg may stray from a place of it. Any distance when absent. */
  room?: (station: IAutoMovieVector3) => number;
}
