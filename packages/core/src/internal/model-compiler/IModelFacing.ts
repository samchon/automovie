import type { IAutoMovieVector3 } from "@automovie/interface";

/** Two directions, the second one possibly named as an axis kept exact. */
export interface IModelFacing {
  readonly out: IAutoMovieVector3;
  readonly along?: IAutoMovieVector3 | "x" | "y" | "z";
}
