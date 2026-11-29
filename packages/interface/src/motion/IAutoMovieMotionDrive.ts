import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionProfile } from "./IAutoMovieMotionProfile";

/**
 * A holder driving one joint of an entity through a closed travel profile: a
 * hand turning a knob or a crank, pulling a lever, opening a door by its
 * handle, a foot pressing a pedal.
 *
 * The joint's value over the act is `profile`, a closed form of film seconds
 * in the joint's unit (degrees for a revolute or continuous joint, metres for
 * a prismatic one), and the holder's effector holds the joint's site with its
 * freedom while it moves. It is authorable data: no callback, so a plan that
 * records it can be stored and replayed. A joint another holder drives over
 * an overlapping window, or a profile leaving the joint's limit, is refused.
 */
export interface IAutoMovieMotionDrive {
  /** The driven joint, named by the link it moves on its entity. */
  joint: IAutoMovieMotionFrameTarget.ILink;

  /** The joint's value through film seconds. */
  profile: IAutoMovieMotionProfile;
}
