import type { IAutoMovieMotionInterval, IAutoMovieStagingOutcomeUndecided } from "@automovie/interface";

/** An open component outside a bound, or a cluster inside one unresolved gap. */
export interface ICubicExcursion {
  readonly interval: IAutoMovieMotionInterval;
  readonly from: number;
  readonly to: number;
  readonly above: boolean;
  readonly value: number;
  readonly worst: number | null;
  readonly local?: IAutoMovieStagingOutcomeUndecided.ILocal;
}
