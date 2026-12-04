import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import type { Model } from "./Model";

/**
 * One source model and its initial bone binding.
 */
export interface IPiece {
  /*
   * The original source model with its existing id and geometry.
   */
  model: Model;

  /*
   * The resolved binding for the performance and renderer.
   */
  worn: IAutoMovieMotionHumanProp.IWorn;
}
