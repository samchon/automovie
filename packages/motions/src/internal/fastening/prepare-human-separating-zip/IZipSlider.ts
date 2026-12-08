import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One independently movable positive-travel part. */
export interface IZipSlider {
  site: IAutoMovieAffordance;
  travel: number;
  axis: IAutoMovieVector3;
}
