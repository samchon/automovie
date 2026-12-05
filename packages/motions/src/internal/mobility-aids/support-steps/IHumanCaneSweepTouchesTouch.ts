import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * One touch: when, and on which side of the walker the tip comes down.
 */
export interface IHumanCaneSweepTouchesTouch {
  /**
   * Seconds since the sweep's start.
   */
  time: number;

  /**
   * The walker's side the tip touches: opposite the foot that lands.
   */
  side: AutoMovieHumanSide;
}
