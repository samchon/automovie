import type { IAutoMovieVector3 } from "@automovie/interface";

/** The resolved world contact that the stride retains. */
export interface IContact {
  position: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}
