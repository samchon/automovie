import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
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
  child: IAutoMovieModelAnchor & { part: string | IAutoMovieModelAnchor.IPart };

  /**
   * Moves the placed part along a direction until it keeps a gap from other
   * parts, as a yoke's beam lies over a neck. Only the connection that places a
   * part takes it.
   */
  clear?: IAutoMovieModelConnection.IClear;
}
export namespace IAutoMovieModelConnection {
  /**
   * Where a part comes to rest when it is brought back from far along `toward`:
   * at the first place where it is `gap` from one of the named parts. The anchors
   * still decide how it lies and where it is across that direction.
   */
  export interface IClear {
    /** The solid parts it keeps the gap from. */
    parts: readonly (string | IAutoMovieModelAnchor.IPart)[];

    /** The way out, in the model's axes at rest, of any nonzero length. */
    toward: IAutoMovieVector3;

    /**
     * Least distance between the solids, metres; 0 lets them touch.
     *
     * @minimum 0
     */
    gap: number;

    /**
     * Parts that hang from the placed one, whose solids keep the gap too. They
     * must move with it as one piece.
     */
    with?: readonly string[];
  }
}
