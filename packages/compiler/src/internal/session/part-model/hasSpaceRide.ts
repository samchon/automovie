import type { IAutoMoviePartSpace } from "@automovie/interface";

/**
 * Fast structural check whether a part-space tree declares any riding child space (`child.ride`).
 *
 * Allows direct staging and environment-rig readers to skip part-space binding with zero work
 * when no riding places exist.
 */
export function hasSpaceRide(space: IAutoMoviePartSpace): boolean {
  for (const child of space.children ?? []) {
    if (child.ride !== undefined) return true;
    if (hasSpaceRide(child.space)) return true;
    if ("repeat" in child && child.repeat?.byKey !== undefined) {
      for (const override of Object.values(child.repeat.byKey)) {
        if (override.space !== undefined && hasSpaceRide(override.space)) {
          return true;
        }
      }
    }
  }
  return false;
}
