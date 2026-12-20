import type { IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

export interface IDeliverySpan extends Omit<IAutoMovieFilmDeliveryPlan.ISegment, "probes"> {
  readonly clip: IAutoMovieExportSource.IClip | null;
  readonly localStart: number;
  readonly localEnd: number;
}
