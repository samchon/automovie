import type { IAutoMovieProductionPngPicture } from "./IAutoMovieProductionPngPicture";

/** The `kind: "png"` variant of `IAutoMovieProductionMediaProbe`. */
export interface IAutoMovieProductionMediaProbePng {
  /** Decoded PNG raster. */
  kind: "png";

  /** Actual pixel width. */
  width: number;

  /** Actual pixel height. */
  height: number;

  /** Complete decoded picture identity. */
  picture: IAutoMovieProductionPngPicture;
}
