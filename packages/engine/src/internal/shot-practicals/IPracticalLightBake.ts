import type { IAutoMovieTransform } from "@automovie/interface";

/** An admitted practical light's seconds and its prop's world at each. */
export interface IPracticalLightBake {
  success: true;

  /** The ascending bake seconds. */
  times: number[];

  /** The prop's world transform at each of `times`, by index. */
  worlds: IAutoMovieTransform[];
}
