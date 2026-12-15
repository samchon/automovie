import type { IAutoMovieMotionFrameTargetLink } from "../frame/IAutoMovieMotionFrameTargetLink";
import type { IAutoMovieMotionProfile } from "../profile/IAutoMovieMotionProfile";

/**
 * A holder driving one joint of an entity through a closed travel profile: a
 * hand turning a knob or a crank, pulling a lever, opening a door by its
 * handle, a foot pressing a pedal.
 *
 * The joint's value over the act is `profile`, a closed form of the driving
 * act's seconds (since its start) in the joint's unit (degrees for a revolute
 * or continuous joint, metres for a prismatic one), and the holder's effector
 * holds the joint's site with its freedom while it moves. Before the profile
 * starts the joint keeps its previous value; after it ends its last value
 * holds. It is authorable data: no callback, so a plan that
 * records it can be stored and replayed. A joint another holder drives over
 * an overlapping window, or a profile leaving the joint's limit, is refused.
 */
export interface IAutoMovieMotionDrive {
  /** The driven joint, named by the link it moves on its entity. */
  joint: IAutoMovieMotionFrameTargetLink;

  /** The joint's value through the driving act's seconds. */
  profile: IAutoMovieMotionProfile;
}
