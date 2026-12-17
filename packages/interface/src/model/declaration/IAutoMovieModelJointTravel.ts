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
  | "follows"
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
   * The greatest travel, as `IAutoMovieAffordance.travel`, or for a joint that
   * turns, the place where it ends.
   */
  travel?: number | IAutoMovieModelJointTravel.IEnd;

  /** How its travel is set from another joint's. */
  follows?: IAutoMovieModelCoupling;

  /** The parts that move rigidly with it; a part has at most one joint. */
  carries: readonly string[];

  /**
   * The joint that carries this one, or `null` for the model's root. Derived
   * when absent, and required for a joint on a part it carries itself.
   */
  rides?: Id | null;
}
export namespace IAutoMovieModelJointTravel {
  /** The end of a turn where a point the joint carries first lies on a plane. */
  export interface IEnd {
    /** The point, on a part the joint carries. */
    point: IAutoMovieModelAnchor;

    /** The plane through this anchor, square to its `+Y`, at rest. */
    plane: IAutoMovieModelAnchor;
  }
}
