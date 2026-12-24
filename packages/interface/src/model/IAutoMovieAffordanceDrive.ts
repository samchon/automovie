import type { IAutoMovieRigStrength } from "../rig/IAutoMovieRigStrength";
import type { AutoMovieModelJointKind } from "./AutoMovieModelJointKind";

/** How a joint of a model moves and what drives it, declared or compiled. */
export interface IAutoMovieAffordanceDrive {
  /** How it moves in its own frame. */
  kind: AutoMovieModelJointKind;

  /**
   * Radius, metres, on which what a turning joint carries rolls about the axis
   * of the joint over whatever it touches. Absent, it does not roll.
   *
   * @exclusiveMinimum 0
   */
  rollingRadius?: number;

  /**
   * What drives the joint by itself, such as a motor or a brake, as the
   * `strength` of a rig's coordinate: newton metres for a turn, newtons for a
   * slide. A `most` of 0 both ways is an axle that turns freely. Absent, it is
   * unknown. Where the `rig` of an `entity` states a strength for the same
   * coordinate, that one counts.
   */
  strength?: IAutoMovieRigStrength;
}
