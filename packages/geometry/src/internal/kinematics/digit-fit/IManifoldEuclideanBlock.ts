/**
 * Euclidean parameter slice in a manifold-aware task-priority LM solve.
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-180`.
 */
export interface IManifoldEuclideanBlock {
  readonly type: "euclidean";

  /** Start index of the slice in the ambient parameter vector `x`. */
  readonly ambientOffset: number;

  /** Number of ambient and tangent coordinates in this slice. */
  readonly size: number;
}
