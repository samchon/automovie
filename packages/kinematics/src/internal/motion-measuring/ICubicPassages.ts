import type { AutoMovieGeometryExactPolynomialsOperations as Polynomial } from "@automovie/geometry";

/** A difference to a bound on one smooth piece, before projection onto the motion clock. */
export interface ICubicPassages {
  readonly type: Polynomial.ICubicRoots["type"];
  readonly roots: Polynomial.IGridRoots;
  /** Stationary offsets in local seconds. Threshold changes leave these unchanged. */
  readonly turns: () => readonly Polynomial.IGridRoot[];
}
