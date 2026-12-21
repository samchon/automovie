/**
 * Rigid-frame `SE(3)` parameter block (`ambientSize = 7`, `tangentSize = 6`)
 * storing `[tx, ty, tz, qx, qy, qz, qw]` with Euclidean translation update and
 * `SO(3)` quaternion retraction `q * Exp(delta_r)`.
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-180`.
 */
export interface IManifoldSe3Block {
  readonly type: "se3";

  /** Start index of `[tx, ty, tz, qx, qy, qz, qw]` in ambient `x`. */
  readonly ambientOffset: number;
}
