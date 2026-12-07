import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The canopy's offset from full inflation and its heading at a time under it.
 */
export interface ICanopy {
  /**
   * Offset from the opened canopy's hips, metres.
   */
  offset: IAutoMovieVector3;

  /**
   * Heading, degrees.
   */
  heading: number;
}
