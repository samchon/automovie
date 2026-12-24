import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidSocket } from "../../skeleton/AutoMovieHumanoidSocket";

/**
 * Keep one point of a sole or hand on its support while a clip plays on
 * another body.
 *
 * A contact holds the point where the target's own limb brings it at `start`,
 * or at the point `at` names. Two contacts of one foot that meet, heel then
 * ball, make a roll: the second takes over where the first left the foot.
 * The limb is solved only when the clip itself misses `budget`, and then at
 * every output frame, not only at the clip's keys. After the contact the limb
 * returns to the clip.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieRetargetSiteContact {
  /** The point that touches. `contacts.sockets` places it on the target. */
  site: IAutoMovieRetargetSiteContact.Site;

  /**
   * What the touching point may do.
   *
   * - `hold`: it stays on one point of the support.
   * - `slide`: it keeps the clip's path along the support and only its height
   *   is held.
   */
  freedom: "hold" | "slide";

  /**
   * First clip second of the contact.
   *
   * @minimum 0
   */
  start: number;

  /**
   * Clip second the contact ends, after `start`. Omit to keep it to the end of
   * the clip.
   *
   * @exclusiveMinimum 0
   */
  release?: number;

  /**
   * The support's world frame by clip second, with its surface on local
   * Y = 0: a moving step, a vehicle's floor or a handle's affordance frame.
   * Omit for the still world floor at Y = 0. A limb turns with its support.
   */
  support?: (time: number) => IAutoMovieRigidTransform;

  /**
   * The point of the support to touch, metres in the support's frame. Give it
   * for a grip. Omit it to touch wherever the limb arrives, which for a sole
   * is the support's surface.
   */
  at?: IAutoMovieVector3;

  /**
   * The greatest miss this shot accepts, in metres: the total travel along the
   * support, and the distance from the held place.
   *
   * @minimum 0
   */
  budget: number;

  /**
   * Keep the foot's or hand's facing on the support too, within this many
   * degrees, as a closed hand keeps a camera. Omit to leave the facing to the
   * clip, as in a pivot.
   *
   * @minimum 0
   */
  turn?: number;
}
export namespace IAutoMovieRetargetSiteContact {
  /** The contact points a leg or an arm can hold. */
  export type Site = Exclude<AutoMovieHumanoidSocket, "seat" | "back">;

  /** How a contact came out. */
  export interface IReport {
    /** Index of the contact in `contacts.sites`. */
    contact: number;

    /** Whether the limb was solved; false keeps the clip's own limb. */
    corrected: boolean;

    /** Travel along the support before correction, metres. */
    authored: number;

    /**
     * Travel along the support, metres. It adds up, so a slide that returns to
     * its start still counts.
     */
    slip: number;

    /** Greatest distance from the held place, metres. */
    gap: number;

    /** Greatest turn away from the held facing, degrees. 0 without `turn`. */
    turned: number;

    /** Greatest depth of the foot's given sockets below the surface, metres. */
    penetration: number;

    /** Clip second of the greatest gap. */
    time: number;

    /**
     * Why a contact still misses its budget, or null when it meets it.
     *
     * - `unreachable`: the place lies beyond the limb's length.
     * - `range`: the limb is long enough, but its joints stop first.
     * - `solver`: neither explains the miss.
     */
    miss: "unreachable" | "range" | "solver" | null;
  }
}
