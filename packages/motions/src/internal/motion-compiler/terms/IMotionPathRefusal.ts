import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/**
 * The effector follows only the first part of its curve, as MoveIt's
 * `computeCartesianPath` reports.
 */
export interface IMotionPathRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "path";

  /**
   * The share of the curve that was followed.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly fraction: number;
}
