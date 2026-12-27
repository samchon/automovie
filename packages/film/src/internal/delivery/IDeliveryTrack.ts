import type {
  AutoMovieExportMetric,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
} from "@automovie/interface";

export interface IDeliveryTrack {
  readonly channel: IAutoMovieExportSource.IChannel;
  readonly width: number;
  readonly metric: AutoMovieExportMetric;
  readonly measure: IAutoMovieFilmDeliveryCapture.Measure;
  readonly keys: Map<number, number[]>;
  tolerance?: number;
  observations?: Float64Array;
  observed?: number;
  residual?: number;
  witness?: number;
}
