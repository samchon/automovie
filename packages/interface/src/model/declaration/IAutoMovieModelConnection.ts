import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * Two parts joined by making the child's anchor coincide with the parent's.
 *
 * The first connection whose child is a part places it: `child = parent anchor *
 * inverse(child anchor)`. Every later one with the same child closes a loop and
 * is checked, as is every connection to a `strut`, which its own ends place. A
 * part that is nobody's child keeps its local frame on the model's.
 *
 * Follows build123d's `joints.py` (`RigidJoint.relative_to`) and CadQuery's
 * `assembly.py` (`Assembly.constrain`).
 */
export interface IAutoMovieModelConnection {
  /** The anchor that stays. */
  parent: IAutoMovieModelAnchor;

  /** The anchor on the part that is placed. */
  child: IAutoMovieModelAnchor & { part: string };
}
