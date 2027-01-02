import type {
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

/** One written channel beside what was observed of its source. */
export interface IMeasuredTrack {
  /** How the source runs between its keys. */
  readonly law: IAutoMovieFilmDeliveryCapture.ITrack["law"]["interpolation"];
  /** How the file runs between them. */
  readonly interpolation: IAutoMovieFilmDeliveryPlan.IStream["interpolation"];
  readonly measure: IAutoMovieFilmDeliveryCapture.Measure;
  /** Numbers in one value. */
  readonly width: number;
  /** Clip second at encoded time zero. */
  readonly start: number;
  /** Clip seconds of the written keys, ascending. */
  readonly seconds: readonly number[];
  /** Observed value at each of these keys. */
  readonly keys: readonly ArrayLike<number>[];
  /** Observed values by clip second, without the limits beside a jump. */
  readonly observed: ReadonlyMap<number, ArrayLike<number>>;
  /** Decoded binary32 seconds relative to the shot, without rounding the difference again. */
  readonly times: Float32Array | Float64Array;
  /** Decoded values, three tuples for each key of a cubic curve. */
  readonly data: Float32Array;
  /** Knots and rates of a cubic curve before they were rounded. */
  readonly spline: Pick<IAutoMovieFilmDeliveryPlan.IStream, "times" | "values"> | null;
}
