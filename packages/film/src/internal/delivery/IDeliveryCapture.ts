import type {
  AutoMovieExportMetric,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

export interface IDeliveryCapture {
  readonly metrics: readonly AutoMovieExportMetric[];
  readonly prefix: readonly string[];
  readonly snapshot: boolean;
  readonly start: number;
  readonly instants: readonly number[];
  readonly laws: readonly IAutoMovieExportSource.IChannel[];
  readonly segment: IAutoMovieFilmDeliveryPlan.ISegment;
  readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
  readonly rows: readonly (readonly Float64Array[])[];
  readonly bytes: number;
  readonly samples: number;
}
