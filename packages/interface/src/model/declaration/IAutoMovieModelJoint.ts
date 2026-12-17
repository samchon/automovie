import type { IAutoMovieModelJointBall } from "./IAutoMovieModelJointBall";
import type { IAutoMovieModelJointTravel } from "./IAutoMovieModelJointTravel";

/**
 * A joint at rest: its axes, its limits and the parts it carries.
 *
 * The joint rides the joint that carries the part its anchor names, unless
 * `rides` states another. A joint that stands on a part it carries itself, as a
 * door's hinge does on its leaf, must state `rides`: MuJoCo and Drake always
 * state a joint's parent.
 *
 * @template Id The model's joint and site ids.
 */
export type IAutoMovieModelJoint<Id extends string = string> =
  | IAutoMovieModelJointTravel<Id>
  | IAutoMovieModelJointBall<Id>;
