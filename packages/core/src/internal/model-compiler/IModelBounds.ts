import type { IAutoMovieVector3 } from "@automovie/interface";

/** An axis-aligned box, metres. */
export interface IModelBounds {
  /** Least corner. */
  readonly min: IAutoMovieVector3;

  /** Greatest corner. */
  readonly max: IAutoMovieVector3;
}
