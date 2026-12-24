import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieAngleRange } from "../../skeleton/IAutoMovieAngleRange";

/**
 * A range of flexion counted from a direction other than the bone's rest, as a
 * measurement or another rig states it.
 *
 * The angle is that of the bone's direction, the `+Y` of its joint's frame, from
 * `from` about the joint's `lateral` by the right-hand rule. Both are read square to
 * `lateral`. The compiler turns the range into offsets from the model's rest. A rest
 * outside the range contradicts it: the joint is then free about this axis, and a
 * finding gives both numbers.
 *
 * @reference sdformat (Apache-2.0), `JointAxis`: a joint axis whose zero is stated
 *   apart from the pose the joint is placed in.
 */
export interface IAutoMovieModelJointLimit extends IAutoMovieAngleRange {
  /**
   * The direction from which the angles count: one in the model's axes at rest, of
   * any nonzero length, or `above` for the direction of the bone this one rides. An
   * angle between two bones counts from `above`, and zero is where they run straight
   * on.
   */
  from: Readonly<IAutoMovieVector3> | "above";
}
