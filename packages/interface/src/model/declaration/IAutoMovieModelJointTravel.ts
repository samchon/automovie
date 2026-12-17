import type { IAutoMovieAffordance } from "../IAutoMovieAffordance";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A joint that moves about or along one axis.
 *
 * `AutoMovieAffordanceKind` gives the axis each kind moves about or along. A
 * joint without `travel` stays at rest, except a `crank`, which is then
 * unlimited.
 *
 * Follows `RevoluteJoint` and `LinearJoint` of build123d's `joints.py`.
 *
 * @template Id The model's joint and site ids.
 */
export interface IAutoMovieModelJointTravel<
  Id extends string = string,
> extends Omit<
  IAutoMovieAffordance<Id>,
  "kind" | "frame" | "extent" | "parts" | "rides"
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

  /** The parts that move rigidly with it; a part has at most one joint. */
  carries: readonly string[];

  /**
   * The joint that carries this one, or `null` for the model's root. Derived
   * when absent, and required for a joint on a part it carries itself.
   */
  rides?: Id | null;
}
