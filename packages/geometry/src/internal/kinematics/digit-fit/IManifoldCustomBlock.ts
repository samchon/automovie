/**
 * Caller-supplied manifold retraction block (`Plus` and optional `Minus`) for
 * generalized local tangent-space steps.
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-180`.
 */
export interface IManifoldCustomBlock {
  readonly type: "custom";

  /** Start index in the ambient parameter vector `x`. */
  readonly ambientOffset: number;

  /** Dimension of this block in ambient space. */
  readonly ambientSize: number;

  /** Dimension of this block in local tangent space. */
  readonly tangentSize: number;

  /** Retract `x` by tangent step `delta`: `x_plus_delta = Plus(x, delta)`. */
  readonly plus: (x: readonly number[], delta: readonly number[]) => number[];

  /** Optional inverse retraction `delta = Minus(y, x)` in tangent space. */
  readonly minus?: (y: readonly number[], x: readonly number[]) => number[];
}
