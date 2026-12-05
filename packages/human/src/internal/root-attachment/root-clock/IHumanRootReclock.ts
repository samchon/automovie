import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

/**
 * One existing radial loop and the original target parameter used by each
 * emitted column.
 */
export interface IHumanRootReclock {
  /**
   * Existing-pole radial controls, in public metres/radians.
   */
  loop: IAutoMovieConstructionPortLoop;
  /**
   * Original target parameter recovered for each emitted radial column.
   */
  clocks: number[];
}
