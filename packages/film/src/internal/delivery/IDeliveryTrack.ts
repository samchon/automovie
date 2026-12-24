import type {
  AutoMovieExportMetric,
  IAutoMovieExportSource,
} from "@automovie/interface";

export interface IDeliveryTrack {
  readonly channel: IAutoMovieExportSource.IChannel;
  readonly width: number;
  readonly metric: AutoMovieExportMetric;
  readonly keys: Map<number, number[]>;
  tolerance?: number;
  observations?: Float64Array;
  observed?: number;
  residual?: number;
  witness?: number;
}
