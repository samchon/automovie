import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigStrength } from "../rig/IAutoMovieRigStrength";
import type { AutoMovieModelJointKind } from "./AutoMovieModelJointKind";

/** How a joint of a model moves and what drives it, declared or compiled. */
export interface IAutoMovieModelPlaceDrive {
  /** Whether it turns or slides. */
  kind: AutoMovieModelJointKind;

  /**
   * The direction in its own frame about which it turns or along which it slides, of any
   * length above 0. A key that is pressed goes along `-Y`, into the face whose `+Y` points
   * out of it. Absent, a `hinge` turns about `+Y`, with `+X` toward the far edge of what it
   * carries, and a `slider` goes along `+X`.
   */
  axis?: IAutoMovieVector3;

  /**
   * States that it goes on without end where it has no `travel`, as a flywheel does. Absent,
   * a joint without a `travel` stands still, unless it follows another one.
   */
  endless?: true;

  /**
   * What people call the joint, such as `pedal`, `knob` or `valve`. It is shown with the
   * joint and in messages, and nothing is decided by it.
   */
  label?: string;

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
