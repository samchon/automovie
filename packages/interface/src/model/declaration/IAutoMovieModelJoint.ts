import type { IAutoMovieAffordance } from "../IAutoMovieAffordance";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A joint at rest: its axis, its limits and the parts it carries.
 *
 * `AutoMovieAffordanceKind` gives the axis each kind moves about or along. A
 * joint without `travel` stays at rest, except a `crank`, which is then
 * unlimited. The joint rides the joint that carries the part its anchor names,
 * unless `rides` states another. A joint that stands on a part it carries
 * itself rides none, so state `rides` when another joint moves it, as MuJoCo
 * takes a body outside every other as a child of the world.
 *
 * Follows build123d's `joints.py` (`RevoluteJoint`, `LinearJoint`).
 *
 * @template Id The model's joint and site ids.
 */
export interface IAutoMovieModelJoint<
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

  /** The joint that carries this one, or `null` for none; derived when absent. */
  rides?: Id | null;
}
