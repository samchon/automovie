import type { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieStagingUnit } from "@automovie/interface";

/** The raw extrema before any allowance, and the polynomial on which they were proved. */
export interface ICubicEvidence {
  readonly body: number;
  readonly coordinate: number;
  readonly unit: AutoMovieStagingUnit;
  readonly start: number;
  readonly seconds: number;
  readonly order: 0 | 1 | 2;
  readonly coefficients: Float64Array;
  readonly raw: ReturnType<typeof AutoMovieGeometryCubicPieceOperations.cubicRange>;
}
