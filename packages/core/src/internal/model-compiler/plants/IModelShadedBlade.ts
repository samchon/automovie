import type { IAutoMovieVector3 } from "@automovie/interface";

/** One blade's share of a canopy. */
export interface IModelShadedBlade {
  /** Its middle in the model, metres. */
  readonly middle: IAutoMovieVector3;

  /** One-sided area, square metres. */
  readonly area: number;
}
