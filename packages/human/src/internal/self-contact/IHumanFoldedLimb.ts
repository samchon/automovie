import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One of the two limbs that a hinge folds together, with unit directions in the pose. */
export interface IHumanFoldedLimb {
  /** Middle of the hinge. */
  readonly joint: AutoMovieVector3Tuple;

  /** Axis of the hinge. */
  readonly axis: AutoMovieVector3Tuple;

  /** From the hinge along the limb's own bone. */
  readonly along: AutoMovieVector3Tuple;

  /** Direction of this limb's bone in the rest pose. */
  readonly restAlong: AutoMovieVector3Tuple;

  /** Square to the bone and the axis, towards the other limb. */
  readonly inward: AutoMovieVector3Tuple;

  /** From the plane that halves the angle of the hinge into this limb. */
  readonly normal: AutoMovieVector3Tuple;

  /** The same normal while the hinge is not bent. */
  readonly rest: AutoMovieVector3Tuple;
}
