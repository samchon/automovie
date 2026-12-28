import type {
  AutoMovieExportMetric,
  IAutoMovieFilmDeliveryCapture,
} from "@automovie/interface";

/** What observing one animated property must know, whatever file it is written to. */
export interface IDeliveryProperty {
  /** Quantity of the error. A second entry replaces the first for a directional light. */
  readonly metrics: readonly [AutoMovieExportMetric, AutoMovieExportMetric?];
  /** How two values differ. The curve of a `turn` runs on the sphere, any other in a straight line. */
  readonly measure: IAutoMovieFilmDeliveryCapture.Measure;
  /** Error a sampled channel is written within when the request states no budget, in the unit of the metric. */
  readonly tolerance: number;
}
