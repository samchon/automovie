import type { IAutoMovieVector3 } from "@automovie/interface";

/** Axes of a cutting plane: to the left and to the front in it, and its normal. */
export interface IHumanSkinPlane {
  readonly left: IAutoMovieVector3;
  readonly front: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
}
