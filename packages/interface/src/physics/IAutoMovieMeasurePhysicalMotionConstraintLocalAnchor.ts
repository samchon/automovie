import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A bone's origin, or a rigid offset from it in the bone's frame. */
export interface IAutoMovieMeasurePhysicalMotionConstraintLocalAnchor {
  /** Discriminator: a local witness; inferred when absent. */
  type?: "local";

  /** The bone the witness rides. */
  bone: string;

  /** The offset in the bone's frame, metres; the bone's origin when absent. */
  localPoint?: IAutoMovieVector3;

  /** Absent from a local witness. */
  ray?: never;

  /** Absent from a local witness. */
  blend?: never;
}
