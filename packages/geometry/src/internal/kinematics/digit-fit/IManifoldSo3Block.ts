/**
 * Unit-quaternion `SO(3)` parameter block (`ambientSize = 4`, `tangentSize = 3`)
 * retracted via right multiplication `q * Exp(delta)`.
 *
 * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
 * `include/ceres/manifold.h:126-180`.
 */
export interface IManifoldSo3Block {
  readonly type: "so3";

  /** Start index of the unit quaternion `[x, y, z, w]` in ambient `x`. */
  readonly ambientOffset: number;
}
