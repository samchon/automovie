import type { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";

/** A difference to a bound on one smooth piece, before projection onto the motion clock. */
export interface ICubicPassages {
  readonly type: AutoMovieGeometryExactPolynomialsOperations.ICubicRoots["type"];
  readonly roots: AutoMovieGeometryExactPolynomialsOperations.IGridRoots;
  /** Stationary offsets in local seconds. Threshold changes leave these unchanged. */
  readonly turns: () => readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[];
}
