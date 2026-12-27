import type {
  AutoMovieExportMetric,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

/** One animated channel that has a destination in the file. */
export interface IDeliveryTarget {
  readonly channel: IAutoMovieExportSource.IChannel;
  readonly binding: IAutoMovieFilmDeliveryPlan.IBinding;
  /** Address of the channel in the delivery plan. */
  readonly path: string[];
  /** Position of the channel among the values the clip answers with. */
  readonly slot: number;
  readonly metric: AutoMovieExportMetric;
  readonly measure: IAutoMovieFilmDeliveryCapture.Measure;
}
