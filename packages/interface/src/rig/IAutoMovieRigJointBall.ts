import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigFreedom } from "./IAutoMovieRigFreedom";
import type { IAutoMovieRigRange } from "./IAutoMovieRigRange";

/**
 * A free ball, whose attitude splits into a swing and a twist.
 *
 * The twist turns the child about `axis`, then the swing turns that axis by the
 * shortest way. `x` and `y` are the components of the swing's rotation vector
 * along the two unit directions square to `axis`: `x` along `side`, `y` along
 * `axis` cross `side`. All three are degrees. The four half-angles of the swing
 * are the bounds of `x` and `y`. Between them the border is a quarter of an
 * ellipse for each pair of neighbouring bounds.
 */
export interface IAutoMovieRigJointBall {
  /** The variant. */
  readonly type: "ball";

  /** Unit twist axis in the joint's frame. */
  readonly axis: IAutoMovieVector3;

  /** Unit direction square to `axis`, in the joint's frame. */
  readonly side: IAutoMovieVector3;

  /** Swing about `side`. */
  readonly x: IAutoMovieRigFreedom;

  /** Swing about `axis` cross `side`. */
  readonly y: IAutoMovieRigFreedom;

  /** Turn of the child about its own `axis`. */
  readonly twist: IAutoMovieRigFreedom;

  /**
   * Ranges of the twist at measured swings. Between them the bounds follow the
   * nearest samples linearly. The range of `twist` still encloses them all.
   * Absent, the range of `twist` holds at every swing.
   */
  readonly twistBySwing?: readonly IAutoMovieRigJointBall.ITwist[];
}
export namespace IAutoMovieRigJointBall {
  /** The twist's range at one swing. */
  export interface ITwist {
    /** Swing `x`, degrees. */
    readonly x: number;

    /** Swing `y`, degrees. */
    readonly y: number;

    /** The range there, degrees. */
    readonly range: IAutoMovieRigRange;
  }
}
