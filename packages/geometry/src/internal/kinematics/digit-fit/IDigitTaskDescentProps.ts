import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import type { IManifoldBlock } from "./IManifoldBlock";

/** One descent using the prepared projection and variable resolution. */
export interface IDigitTaskDescentProps extends Omit<
  IAutoMovieFitDigitDescent.IProps,
  "project" | "step"
> {
  /** Apply the secondary correction only after the primary is within tolerance. */
  secondaryAfterPrimary?: boolean;

  /** Variable convergence threshold, independent of projection and differencing. */
  convergenceStep?: (jacobian: readonly (readonly number[])[]) => number;

  /**
   * Ceres-style `EvaluationCallback` invoked once before reading residuals
   * and/or Jacobians at `x`.
   *
   * When a trial step is accepted and promoted to the next linearization point,
   * `prepare` is called with `needJacobian = true, isNewPoint = false` so the
   * caller can reuse FK state already computed during the trial evaluation.
   *
   * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
   * `include/ceres/evaluation_callback.h:61-80`.
   */
  prepare?: (
    x: readonly number[],
    needJacobian: boolean,
    isNewPoint: boolean,
  ) => void;

  /**
   * Optional Ceres-style manifold parameter blocks (`euclidean`, `so3`, `se3`,
   * `custom`) whose tangent dimensions sum to the prepared tangent dimension
   * `n`. When omitted, all `n` coordinates update in flat Euclidean space.
   *
   * Source: `ceres-solver/ceres-solver@70d6efc7c7` (BSD-3-Clause),
   * `include/ceres/manifold.h:126-180`.
   */
  manifolds?: readonly IManifoldBlock[];
}
