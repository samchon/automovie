import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISiteOn } from "./ISiteOn";

/**
 * The hand on its site at a hold waypoint.
 */
export interface ISite {
  /**
   * The world point the contact is put at.
   */
  point: IAutoMovieVector3;
  /**
   * The contact in the hand's rest frame from the wrist.
   */
  contact: IAutoMovieVector3;
  /** Guide the approach and return by this point of the rigid tool. */
  transportContact?: true;
  /**
   * The hand's world rotation on the site; free when absent.
   */
  rotation?: IAutoMovieQuaternion;
  /**
   * The effector's hard point-displacement limits, in the same local frame as
   * contact.
   */
  limits?: IAutoMovieHumanLimbGoal["limits"];
  /**
   * The radius of the region's disc about the point the contact may land in,
   * metres.
   */
  disc: number;
  /**
   * Maximum distance in metres between the hand skin and a held material
   * site.
   */
  skinDistance?: number;
  /**
   * The segment of another arm of the problem the site rides on, which that
   * arm moves as it is solved: the site's point, normal and rotation are then
   * that segment's own (`point` and `rotation` above where the base holds
   * it). A site of the body or another body rides nothing.
   */
  on?: ISiteOn;
  /**
   * Whether the hand touches the site here (`IAutoMovieHumanLimbGoal.touch`):
   * it is met to `HUMAN_ARM_TRAJECTORY_TOUCH` or the waypoint fails.
   */
  touch?: true;
  /**
   * How the hand may turn off `rotation` without breaking the hold
   * (`IAutoMovieHumanLimbGoal.freedom`): every reading of the hand's turn
   * reads the swing left once the free turns are taken
   * (`HumanContactFreedom`).
   */
  freedom?: IAutoMovieMotionContactFreedom;
}
