import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A leg's rest geometry `leggedRange` bounds its range of motion from, in the
 * body's frame.
 */
export interface ILeggedRange {
  /**
   * The leg's first joint at rest.
   */
  joint: IAutoMovieVector3;

  /**
   * The tip's joint at rest.
   */
  tip: IAutoMovieVector3;

  /**
   * The sole at rest.
   */
  sole: IAutoMovieVector3;

  /**
   * How far the tip's joint may lie from the first joint.
   */
  reach: number;
}
