import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * A support key with the scene's ratio at which it ends.
 */
export interface ITimed {
  /**
   * The scene's ratio at which the key ends.
   */
  ratio: number;

  /**
   * The support key.
   */
  key: IAutoMovieMotionHumanSupport.IStance;
}
