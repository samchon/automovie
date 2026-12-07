import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IPrepareSupportHeldFramesPrepareSupportHeldFramesHeldFramesPivot {
  /**
   * The offset in the end bone's frame, metres.
   */
  local: IAutoMovieVector3;

  /**
   * The socket's world place at the key before, then after.
   */
  at: readonly [IAutoMovieVector3, IAutoMovieVector3];
}
