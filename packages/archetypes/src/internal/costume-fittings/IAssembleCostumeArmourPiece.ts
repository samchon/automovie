import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import type { AssembleCostumeArmourModel } from "./AssembleCostumeArmourModel";

/**
 * One source model and its initial bone binding.
 */
export interface IAssembleCostumeArmourPiece {
  /**
   * The original source model with its existing id and geometry.
   */
  model: AssembleCostumeArmourModel;

  /**
   * The resolved binding for the performance and renderer.
   */
  worn: IAutoMovieMotionHumanProp.IWorn;
}
