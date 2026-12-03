import type { IAutoMovieMeasurePhysicalMotionConstraint } from "./IAutoMovieMeasurePhysicalMotionConstraint";

/** A point past a bone's origin on the line from another bone's origin. */
export interface IAutoMovieMeasurePhysicalMotionConstraintRayAnchor {
  /** Discriminator: a ray witness; inferred from `ray` when absent. */
  type?: "ray";

  /** The bone whose origin the ray passes. */
  bone: string;

  /** The ray's source bone and its extension past `bone`. */
  ray: IAutoMovieMeasurePhysicalMotionConstraint.IRay;

  /** Absent from a ray witness. */
  localPoint?: never;

  /** Absent from a ray witness. */
  blend?: never;
}
