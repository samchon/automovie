import type { IAutoMovieMotionInterval, IAutoMovieStagingOutcomeUndecided } from "@automovie/interface";

/** A time in which a number differs between two motions by more than a tolerance. */
export interface IDifference {
  readonly interval: IAutoMovieMotionInterval;

  /** The greatest difference in size, with its sign. */
  readonly most: number;

  /** A readable witness, absent when only the local clock resolves the correction. */
  readonly worst: number | null;
  readonly local?: IAutoMovieStagingOutcomeUndecided.ILocal;
}
