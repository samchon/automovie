import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** What one value or root does over a part of the time. */
export interface ICurvePart {
  /** Seconds that it covers. */
  readonly interval: IAutoMovieMotionInterval;

  /** Its curve. */
  readonly curve: IAutoMovieStagedCurve;
}
