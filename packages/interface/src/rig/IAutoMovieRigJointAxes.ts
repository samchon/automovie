import type { IAutoMovieRigAxis } from "./IAutoMovieRigAxis";

/**
 * Axes that act one after the other.
 *
 * The child's frame is the joint's frame followed by the motion of each axis in
 * order, so a later axis is carried by the earlier ones. An empty list joins
 * both links rigidly.
 */
export interface IAutoMovieRigJointAxes {
  /** The variant. */
  readonly type: "axes";

  /** The axes from parent to child. */
  readonly axes: readonly IAutoMovieRigAxis[];
}
