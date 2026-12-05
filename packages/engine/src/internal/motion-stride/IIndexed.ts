import type { IAutoMovieMotionStride } from "@automovie/interface";

/**
 * A stance's window with its index.
 */
export interface IIndexed extends IAutoMovieMotionStride.IWindow {
  index: number;
}
