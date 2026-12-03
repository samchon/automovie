import type { IAutoMovieMeasurePhysicalMotionConstraint } from "./IAutoMovieMeasurePhysicalMotionConstraint";

/** A point between two bones' origins. */
export interface IAutoMovieMeasurePhysicalMotionConstraintBlendAnchor {
  /** Discriminator: a blend witness; inferred from `blend` when absent. */
  type?: "blend";

  /** The bone the blend starts from. */
  bone: string;

  /** The other bone and the share of the way toward it. */
  blend: IAutoMovieMeasurePhysicalMotionConstraint.IBlend;

  /** Absent from a blend witness. */
  localPoint?: never;

  /** Absent from a blend witness. */
  ray?: never;
}
