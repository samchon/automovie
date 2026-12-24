import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieClinicalAxis } from "../pose/AutoMovieClinicalAxis";
import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";

/**
 * A joint that turns along when the segment it carries is raised.
 *
 * The raise `e` is the angle in degrees between the carried segment and `from`.
 * Above `after`, with `over = e - after`, the joint turns by
 * `share * over^2 / (over + ease)`. The turn starts without a jump in speed and
 * comes to `share` degrees a degree. The carried joint turns back by as much, so
 * its segment points where the pose says.
 *
 * It serves a pose that says where a limb points and leaves the joint that
 * carries the limb open. A pose that states this joint's angle keeps it.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then `bone` and `axis` name a
 *   coordinate.
 */
export interface IAutoMovieJointFollow {
  /** The joint that turns along. */
  bone: AutoMovieHumanoidBone;

  /** Which of its angles. */
  axis: AutoMovieClinicalAxis;

  /** The joint it carries, its child, where the raised segment begins. */
  of: AutoMovieHumanoidBone;

  /** The child of `of`, where the raised segment ends. */
  toward: AutoMovieHumanoidBone;

  /**
   * The direction a raise is measured from, as the skeleton stands at rest. The
   * parent of `bone` carries it along. Not zero.
   */
  from: IAutoMovieVector3;

  /** The raise up to which the joint stays still, in degrees. */
  after: number;

  /** Degrees of turn for one degree of raise, far above `after`. */
  share: number;

  /** How gradually the turn sets in, in degrees, above zero. */
  ease: number;
}
