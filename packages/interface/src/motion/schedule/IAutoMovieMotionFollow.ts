import type { IAutoMovieMotionContactFreedom } from "../contact/IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";

/**
 * A holder carried by an entity's moving site, the entity leading: hands on a
 * steering wheel the trajectory turns, feet on pedals the crank carries, a hand on
 * an escalator's handrail, a rider's hands on reins the horse's head moves.
 *
 * The holder's effector is held to the site, read live at every second, with
 * the contact's freedom (`ring` on a rim, `cylinder` on a bar, `slab` with a
 * heel-down `bias` on a pedal or a stirrup), so it goes where the entity's
 * own plan takes the site and slides only as the freedom allows. The claim
 * names the site, the role and the window, and the occupancy ledger admits
 * it.
 */
export interface IAutoMovieMotionFollow {
  /** The occupancy of the leading site. */
  claim: IAutoMovieMotionSlot.IClaim;

  /**
   * What the held contact may move freely (`IAutoMovieHumanLimbGoal.freedom`);
   * when absent, the contact's rotation is weighed against the limb's comfort
   * rather than held exactly.
   */
  freedom?: IAutoMovieMotionContactFreedom;
}
