import type { IAutoMovieVector3 } from "@automovie/interface";

/** The shared displacement, swing interval and capture result for a diagonal pair. */

export interface IPhysicalBalanceStepPair {
  /**
   * The displacement both feet take.
   */
  travel: IAutoMovieVector3;

  /**
   * Its length, metres.
   */
  distance: number;

  /**
   * The swing's duration, seconds.
   */
  seconds: number;

  /**
   * Whether the capture point lands inside the new support.
   */
  viable: boolean;

  /**
   * How far past the new support it lands, metres.
   */
  violation: number;
}
