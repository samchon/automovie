import type {
  IAutoMovieModelDrawingFinish,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Reads the measures of a finish in metres from the middle of a cell. */
export interface IFinishRuler {
  readonly half: IAutoMovieVector3;

  /** Metres of one unit. */
  readonly unit: number;

  /** A place or a half size along an axis. */
  across(
    measure: IAutoMovieModelDrawingFinish.Measure,
    axis: IAutoMovieModelDrawingFinish.Axis,
  ): number;

  /** A height above the middle, from a share of the whole length. */
  along(
    measure: IAutoMovieModelDrawingFinish.Measure,
    axis: IAutoMovieModelDrawingFinish.Axis,
  ): number;
}
