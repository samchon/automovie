import type { IAutoMovieModel } from "@automovie/interface";

/**
 * Inputs to `validateTextureScale`, measuring mesh UV bounding spans and
 * validating tile scale against them.
 */
export interface IValidateTextureScaleProps {
  /**
   * Borrowed current models whose resident mesh UVs and named material
   * bindings supply scale meaning.
   */
  models: readonly IAutoMovieModel[];
}
