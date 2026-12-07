import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * One end of the crawl as the clock reads it.
 */
export interface IEnd {
  /**
   * The contact part at the end.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /**
   * Its phase in the stride cycle: 0 for the right hand and the left foot,
   * one half for the other pair, the diagonal sequence of a quadrupedal walk
   * (Hildebrand 1965).
   */
  phase: number;
}
