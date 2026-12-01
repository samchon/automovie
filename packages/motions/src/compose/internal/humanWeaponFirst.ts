import type { IAutoMovieMotionWeaponContact } from "@automovie/interface";

/*
 * The first of an action's resolved contacts.
 * Parameter events: The action's weapons' contacts.
 * Returns: The earliest, or null when the weapons met nothing.
 */
export function humanWeaponFirst(
  events: readonly IAutoMovieMotionWeaponContact[],
): IAutoMovieMotionWeaponContact | null {
  let best: IAutoMovieMotionWeaponContact | null = null;
  for (const e of events)
    if (best === null || e.seconds < best.seconds) best = e;
  return best;
}
