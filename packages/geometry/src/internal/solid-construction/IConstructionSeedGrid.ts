import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Pre-sampled coarse 17x32 host grid cached across seed searches. */
export interface IConstructionSeedGrid {
  readonly count: number;
  readonly u: Float64Array;
  readonly v: Float64Array;
  readonly px: Float64Array;
  readonly py: Float64Array;
  readonly pz: Float64Array;
  readonly failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null;
}
