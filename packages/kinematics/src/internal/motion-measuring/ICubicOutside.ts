import type { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";

import type { ICubicBoundary } from "./ICubicBoundary";

/** A component outside a bound, with the inward limits of its two local root brackets. */
export interface ICubicOutside extends ICubicBoundary {
  readonly previous: AutoMovieGeometryExactPolynomialsOperations.IGridRoot | undefined;
  readonly next: AutoMovieGeometryExactPolynomialsOperations.IGridRoot | undefined;
  readonly localBegin: number;
  readonly localEnd: number;
}
