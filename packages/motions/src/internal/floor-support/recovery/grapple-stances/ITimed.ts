import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * A support key with the cumulative ratio at which it ends.
 */
export interface ITimed {
  /**
   * The cumulative ratio at which the key ends.
   */
  ratio: number;
  /**
   * The support key.
   */
  key: IAutoMovieMotionHumanSupport.IStance;
}
