import type { IAutoMovieResolvedDuration } from "@automovie/interface";

/** A duration whose wanted seconds follow a curve. */
export interface ICurveWish extends Omit<
  IAutoMovieResolvedDuration,
  "prefers"
> {
  /** Number of the duration. */
  readonly index: number;

  /** The curve. */
  readonly curve: IAutoMovieResolvedDuration.ICurve;
}
