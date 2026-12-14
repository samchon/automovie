import type { IAutoMovieChainBone } from "@automovie/interface";

/**
 * Mid and effector world frames in the prepared model-metre frame.
 */
export interface IFrames {
  /**
   * Mid frame used to recover its articulation-free parent and orient the
   * effector.
   */
  lower: IAutoMovieChainBone;

  /**
   * Actual effector frame, including its own current articulation.
   */
  effector: IAutoMovieChainBone;
}
