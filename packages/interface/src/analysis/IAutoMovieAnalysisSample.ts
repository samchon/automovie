import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One value of one metric at one place, for a field overlay.
 *
 * Its key must name a metric the same run measured. A run carries at most
 * `AutoMovieCoreAnalysisMaxSamples` (4096) samples; a larger field is
 * refused, never truncated.
 */
export interface IAutoMovieAnalysisSample {
  /** Non-blank stable sample identity, unique within the run. */
  id: string;

  /** Metric key this sample is a field of. */
  key: string;

  /** World position in metres; every component finite. */
  position: IAutoMovieVector3;

  /** Value at {@link position}, in the metric's unit. */
  value: number;
}
