import type { IAutoMovieVector3 } from "@automovie/interface";

/** A bar's rest slot and dimensions for reuse at matching samples. */
export interface IEquineHeadClearanceBar {
  /** The part id. */
  id: string;

  /** The part's place among the rest model's parts. */
  index: number;

  /** The bar's height, metres. */
  height: number;

  /** The bar's local half axis, metres. */
  half: IAutoMovieVector3;

  /** The bar's radius, metres. */
  radius: number;
}
