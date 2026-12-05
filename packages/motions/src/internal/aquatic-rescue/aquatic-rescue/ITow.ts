import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The rescue's shared geometry, read the same way by the rescuer and the
 * victim.
 */
export interface ITow {
  /**
   * The victim's root at the hold, world metres.
   */
  from: IAutoMovieVector3;

  /**
   * Unit horizontal direction toward the edge.
   */
  toward: IAutoMovieVector3;

  /**
   * Metres the victim travels.
   */
  length: number;

  /**
   * Seconds the tow takes.
   */
  end: number;
}
