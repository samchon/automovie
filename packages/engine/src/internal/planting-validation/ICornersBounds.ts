import type { IAutoMovieVector3 } from "@automovie/interface";

/** A derived canopy's recipe-local box. */
export interface ICornersBounds {
  /** The lower corner. */
  min: IAutoMovieVector3;

  /** The upper corner. */
  max: IAutoMovieVector3;
}
