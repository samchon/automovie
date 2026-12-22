/** Output of a deformed 3D convex-hull signed-distance evaluation. */
export interface IDeformedConvexHullSdfResult {
  /** Signed distances of length `Q`: negative inside, 0 on boundary, positive outside. */
  readonly distances: Float64Array;

  /** True iff every hull face was degenerate in the deformed pose. */
  readonly allDegenerate: boolean;

  /** Number of degenerate hull faces skipped during evaluation. */
  readonly degenerateFaceCount: number;
}
