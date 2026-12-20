import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

export interface IDeliveryCapture {
  readonly sampled: readonly number[];
  readonly segment: IAutoMovieFilmDeliveryPlan.ISegment;
  readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
  readonly rows: readonly (readonly Float64Array[])[];
  readonly bytes: number;
  readonly samples: number;
}
