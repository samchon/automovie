/**
 * Exact `O(D^2)` vertex-equivalent parameter L2 metric for a Mode-B linear
 * shape basis (`||R (c_1 - c_2)||_2 = ||B (c_1 - c_2)||_2`).
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/shape/gnm_utils.py:329-378` (upgraded to float64 thin Householder QR).
 */
export interface IHumanModeBGramMetric {
  /** Number of basis components `D`. */
  readonly dimension: number;

  /** Master mesh vertex count `V`. */
  readonly vertexCount: number;

  /** Ordered basis component names matching columns of `upperFactor`. */
  readonly names: readonly string[];

  /** Row-major `D x D` upper-triangular float64 Gram factor `R` (`R^T R = B^T B`). */
  readonly upperFactor: Float64Array;

  /** Vertex-space L2 norm `||B * weights||_2` in metres, evaluated in `O(D^2)`. */
  norm(weights: ArrayLike<number>): number;

  /** Vertex-space L2 distance `||B * (weightsA - weightsB)||_2` in metres. */
  distance(weightsA: ArrayLike<number>, weightsB: ArrayLike<number>): number;

  /** Per-vertex RMS displacement `||B * weights||_2 / sqrt(V)` in metres. */
  rmsVertexDisplacement(weights: ArrayLike<number>): number;
}
