import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

/*
 * What a jump push's arm tracks read and what they are.
 */

/**
 * What a jump push builds its arm tracks from.
 */
export interface IJumpPushArmsScope {
  /**
   * The fixed entry snapshot supplying the push's initial values and rates.
   */
  entry: IAutoMovieMotionHumanEntryState;
}
