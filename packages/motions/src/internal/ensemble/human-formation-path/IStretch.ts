import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One straight stretch of a path frame.
 */
export interface IStretch {
  /**
   * Its first corner, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * Its unit direction's x.
   */
  dx: number;

  /**
   * Its unit direction's z.
   */
  dz: number;

  /**
   * The arc distance at its start, metres.
   */
  start: number;

  /**
   * Its length, metres.
   */
  length: number;

  /**
   * Its heading, degrees.
   */
  heading: number;

  /**
   * The half length its corner with the next stretch turns over, metres; none
   * for the last stretch.
   */
  halfNext: number | undefined;

  /**
   * The half length its corner with the stretch before turns over, metres; none
   * for the first stretch.
   */
  halfBefore: number | undefined;
}
