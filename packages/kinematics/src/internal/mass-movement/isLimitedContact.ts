import type { IAutoMovieResolvedContact } from "@automovie/interface";

/**
 * Tell whether something is stated of the size of a contact's force.
 *
 * What all other contacts give together is a cone, and a limit is none. A limit counts along
 * the normal, so a contact without a normal has none. A pull that one corner holds alone only
 * shifts its cone, but one that several corners share is a limit of their sum.
 */
export function isLimitedContact(
  { normal, most, share, force, pull, corners }: Pick<IAutoMovieResolvedContact, "normal" | "most" | "share" | "force" | "pull" | "corners">,
): boolean {
  return share !== null || (normal !== null && (most !== null || force !== null || (pull !== null && pull > 0 && pull < Infinity && corners.length > 1)));
}
