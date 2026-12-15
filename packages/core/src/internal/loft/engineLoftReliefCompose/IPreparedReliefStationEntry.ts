import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

/** Precomputed station-level B-spline basis and bearing cross for one unshifted relief. */
export interface IPreparedReliefStationEntry {
  readonly relief: IAutoMovieLoftRelief;
  readonly span: number;
  readonly su: number;
  readonly sv: number;
  readonly iu: number;
  readonly wu: readonly number[];
  readonly du: readonly number[];
  readonly eu: readonly number[];
  readonly bearingCross: AutoMovieVector3Tuple | undefined;
}
