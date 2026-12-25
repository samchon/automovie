import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** One coordinate that runs at a stated rate for a time. */
export interface IRateRun {
  /** Number of the path that states it. */
  readonly statement: number;

  /** Number of the body. */
  readonly body: number;

  /** Number of the coordinate. */
  readonly coordinate: number;

  /** When it runs. */
  readonly interval: IAutoMovieMotionInterval;

  /** Its rate over the seconds of the staging, in its own unit per second. */
  readonly rate: IAutoMovieStagedCurve;

  /** Seconds in which it goes over from the rate that is there, and to rest at the end. */
  readonly ramp: number;
}
