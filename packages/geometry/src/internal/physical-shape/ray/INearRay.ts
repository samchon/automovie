import type { IAutoMovieVector3 } from "@automovie/interface";

/** A line in binary64 with the greatest error of any coordinate. */
export interface INearRay {
  from: IAutoMovieVector3;

  /** The direction, of any length. */
  along: IAutoMovieVector3;

  /** Greatest absolute error of a coordinate of `from`. */
  fromError: number;

  /** Greatest absolute error of a coordinate of `along`. */
  alongError: number;
}
