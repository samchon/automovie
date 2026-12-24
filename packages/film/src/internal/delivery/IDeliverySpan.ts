import type {
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";

export interface IDeliverySpan extends Omit<
  IAutoMovieFilmDeliveryPlan.ISegment,
  "probes"
> {
  readonly clip: IAutoMovieExportSource.IClip | null;
  readonly scene?: IAutoMovieSceneDisplay | undefined;
  readonly aspect?: number | undefined;
  readonly localStart: number;
  readonly localEnd: number;
}
