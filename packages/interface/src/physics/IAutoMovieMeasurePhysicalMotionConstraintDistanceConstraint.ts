import type { IAutoMovieMeasurePhysicalMotionConstraint } from "./IAutoMovieMeasurePhysicalMotionConstraint";

/** A pairwise separation, including support-to-root spread. */
export interface IAutoMovieMeasurePhysicalMotionConstraintDistanceConstraint
  extends IAutoMovieMeasurePhysicalMotionConstraint.IConstraintBase {
  /** Pairwise separation, including support-to-root spread. */
  kind: "distance";

  /** First witness. */
  from: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

  /** Second witness. */
  to: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

  /**
   * When true, measure world X/Z separation only; omitted or false includes
   * world Y.
   */
  horizontal?: boolean;
}
