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
 * ellipse for each pair of neighbouring bounds, unless `border` states a measured
 * one.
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
   * The measured border of the swing, in place of the ellipses. The ranges of `x`
   * and `y` still bound each of both alone, and `null` bounds nothing. Absent, the
   * ellipses hold.
   */
  readonly border?: IAutoMovieRigJointBall.IBorder;

  /**
   * Ranges of the twist at measured swings. Between them the bounds follow the
   * nearest samples linearly. The range of `twist` still encloses them all.
   * Absent, the range of `twist` holds at every swing.
   */
  readonly twistBySwing?: readonly IAutoMovieRigJointBall.ITwist[];
}
export namespace IAutoMovieRigJointBall {
  /**
   * A closed border around a direction, for ranges that no ellipse about the zero of
   * the ball describes.
   *
   * It holds the direction to which the swing turns `axis`. That direction lies at an
   * angle from `pole` and at an azimuth around it, and the angle never exceeds the
   * greatest one of its azimuth.
   */
  export interface IBorder {
    /** Unit direction inside the border, in the joint's frame, from which the angle counts. */
    readonly pole: IAutoMovieVector3;

    /**
     * Unit direction square to `pole`, in the joint's frame. The azimuth is 0 toward
     * it and 90 degrees toward `pole` cross `from`.
     */
    readonly from: IAutoMovieVector3;

    /**
     * The greatest angle at azimuths in rising order. It is linear between two rows,
     * and from the last one on to the first. A single row states a cone.
     *
     * @minItems 1
     */
    readonly rows: readonly IReach[];
  }

  /** The greatest angle from the pole at one azimuth. */
  export interface IReach {
    /**
     * Azimuth, degrees.
     *
     * @minimum 0
     * @exclusiveMaximum 360
     */
    readonly at: number;

    /**
     * Greatest angle from the pole, degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 180
     */
    readonly most: number;
  }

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
