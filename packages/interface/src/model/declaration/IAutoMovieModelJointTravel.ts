import type { IAutoMovieAffordance } from "../IAutoMovieAffordance";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelCoupling } from "./IAutoMovieModelCoupling";

/**
 * A joint that moves about or along one axis.
 *
 * `AutoMovieAffordanceKind` gives the axis each kind moves about or along. A
 * joint without `travel` takes the range a coupling gives it. Without one it
 * stays at rest, except a `crank`, which is then unlimited.
 *
 * Follows `RevoluteJoint` and `LinearJoint` of build123d's `joints.py`.
 *
 * @template Id The model's joint and site ids.
 * @todo Waits for the engine to use any declared site and joint with any
 *   effector whose shape and load fit. Then a site with its contact shape, or a
 *   joint, replaces this type.
 */
export interface IAutoMovieModelJointTravel<
  Id extends string = string,
> extends Omit<
  IAutoMovieAffordance<Id>,
  | "kind"
  | "frame"
  | "extent"
  | "parts"
  | "rides"
  | "travel"
  | "reverse"
  | "follows"
  | "beam"
> {
  /** What moves. */
  kind:
    | "hinge"
    | "slider"
    | "knob"
    | "button"
    | "trigger"
    | "crank"
    | "wheel"
    | "pedal";

  /** The joint's frame at rest. */
  at: IAutoMovieModelAnchor;

  /**
   * The greatest travel, as `IAutoMovieAffordance.travel`, or the place where it
   * ends, or for a joint that turns, the way a point on it goes.
   */
  travel?: number | IAutoMovieModelJointTravel.IEnd | IAutoMovieModelJointTravel.IArc;

  /**
   * The greatest travel the other way from rest, as `IAutoMovieAffordance.reverse`,
   * or where or how far along an arc it ends, stated as `travel` states it.
   */
  reverse?: number | IAutoMovieModelJointTravel.IEnd | IAutoMovieModelJointTravel.IArc;

  /** How its travel is set from another joint's. */
  follows?: IAutoMovieModelCoupling;

  /** The parts that move rigidly with it; a part has at most one joint. */
  carries: readonly string[];

  /**
   * The joint that carries this one, or `null` for the model's root. Derived
   * when absent, and required for a joint on a part it carries itself.
   */
  rides?: Id | null;

  /**
   * What a `hinge` that carries one round straight bar along its `+X`, a limb,
   * is made of, so that the wind bends it. The compiler measures the length
   * and radius from the bar, a `strut` declared from `{ part: null, contact:
   * <this id> }` to `{ part: null, contact: <this id>, reach: { x } }` and
   * nothing more, so it starts at the hinge along its `+X` by construction.
   */
  beam?: IAutoMovieModelJointTravel.IBeam;
}
export namespace IAutoMovieModelJointTravel {
  /**
   * A limb's material, each value from a measurement of the species, such as
   * green wood's for a branch.
   */
  export interface IBeam {
    /**
     * Young's modulus, pascals.
     *
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * Kilograms per cubic metre: what the limb and the twigs it carries weigh
     * over its own volume.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * The leaf area it carries, its twigs' included, square metres.
     *
     * @minimum 0
     */
    leaves: number;

    /**
     * The damping ratio of its sway.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    damping: number;
  }

  /** A turn measured along the arc a point makes, as a lever's throw is. */
  export interface IArc {
    /**
     * The way the point goes round the axis, metres.
     *
     * @exclusiveMinimum 0
     */
    arc: number;

    /**
     * How far the point lies from the axis, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }

  /**
   * The end of a turn or a slide where a point the joint moves first lies on a
   * plane, as a drawer stops at its cabinet's back.
   */
  export interface IEnd {
    /** The point, on a part this joint or a joint riding it carries. */
    point: IAutoMovieModelAnchor;

    /** The plane through this anchor, square to its `+Y`, at rest. */
    plane: IAutoMovieModelAnchor;
  }
}
