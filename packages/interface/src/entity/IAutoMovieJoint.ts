import type { IAutoMovieJointContinuous } from "./IAutoMovieJointContinuous";
import type { IAutoMovieJointFixed } from "./IAutoMovieJointFixed";
import type { IAutoMovieJointPrismatic } from "./IAutoMovieJointPrismatic";
import type { IAutoMovieJointRevolute } from "./IAutoMovieJointRevolute";
import type { IAutoMovieJointSpherical } from "./IAutoMovieJointSpherical";

/**
 * How a link moves relative to its parent: not at all, about one axis, along
 * one axis, or about its origin.
 *
 * The variants follow URDF's joint types and MuJoCo's hinge, slide and ball
 * joints. A `revolute` joint turns degrees about `axis` by the right-hand rule
 * within its range (a hinge, a knob, a knee); a `continuous` joint turns
 * without bound (a road wheel's spin, a crank, a revolving door); a `prismatic`
 * joint slides metres along `axis` (a drawer, a button, a pedal, a suspension
 * strut, an elevator car); a `spherical` joint turns freely about its origin
 * within its rotational limit (a shoulder, a hip, an oarlock); a `fixed` joint
 * has no value. Axes are unit vectors in the link's rest frame. A coupled
 * joint's value comes from its leader and is set directly only through a
 * reversible coupling.
 *
 * A link that moves in two ways, such as one that turns and slides, is two links
 * in a row, and the first of them needs no matter. The rig that a staging moves
 * reads each value as one coordinate with its axis, its range and its unit.
 */
export type IAutoMovieJoint =
  | IAutoMovieJointFixed
  | IAutoMovieJointRevolute
  | IAutoMovieJointContinuous
  | IAutoMovieJointPrismatic
  | IAutoMovieJointSpherical;
