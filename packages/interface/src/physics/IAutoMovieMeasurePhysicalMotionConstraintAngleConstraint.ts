import type { IAutoMovieMeasurePhysicalMotionConstraint } from "./IAutoMovieMeasurePhysicalMotionConstraint";

/** A bend from a straight three-point chain. */
export interface IAutoMovieMeasurePhysicalMotionConstraintAngleConstraint
  extends IAutoMovieMeasurePhysicalMotionConstraint.IConstraintBase {
  /** Bend from a straight three-point chain. */
  kind: "angle";

  /** Proximal witness. */
  from: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

  /** Joint centre. */
  pivot: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;

  /** Distal witness. */
  to: IAutoMovieMeasurePhysicalMotionConstraint.IAnchor;
}
