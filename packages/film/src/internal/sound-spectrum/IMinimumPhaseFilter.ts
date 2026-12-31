import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** A prepared minimum-phase filter kernel applied to any signal by overlap-add. */
export interface IMinimumPhaseFilter {
  /** Filter `samples` without delay, returning `samples.length + ring` samples. */
  apply(samples: Float64Array, work?: IAutoMovieWorkObserver): Float64Array;
}
