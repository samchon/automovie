import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactCurves } from "./IContactCurves";

/**
 * Tell whether something is stated of the size of a contact's force.
 *
 * What all other contacts give together is a cone, and a limit is none. A limit counts along
 * the normal, so a contact without a normal has none. A pull that one corner holds alone only
 * shifts its cone, but one that several corners share is a limit of their sum. Friction in motion
 * and an axle that passes on the force are limits too.
 */
export function isLimitedContact(
  { normal, most, share, force, pull, corners, slides, passes, slid, passed }:
    Pick<AutoMovieKinematicsMassSupport.IContact, "normal" | "most" | "share" | "force" | "pull" | "corners" | "slides" | "passes"> & Partial<IContactCurves>,
): boolean {
  return share !== null ||
    !!slides ||
    !!passes ||
    !!slid?.length ||
    !!passed ||
    (normal !== null &&
    (most !== null ||
    force !== null ||
    (pull !== null &&
    pull > 0 &&
    pull < Infinity &&
    corners.length > 1)));
}
