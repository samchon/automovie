import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Each foot's own long axis, where the rest pose shows one.
 */
export interface IFootAxes {
  left: IAutoMovieVector3 | undefined;
  right: IAutoMovieVector3 | undefined;
}
