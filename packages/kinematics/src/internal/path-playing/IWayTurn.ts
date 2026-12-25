import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A turn of a frame about one of its own axes over time. */
export interface IWayTurn {
  /** Unit axis in the frame. */
  readonly axis: IAutoMovieVector3;

  /** Degrees over the seconds since the begin. */
  readonly angle: IAutoMovieStagedCurve;
}
