import type { IAutoMovieFootfallPattern } from "@automovie/interface";

/**
 * Support limbs with this same geometry share their floor rows.
 */
export function physicalSupportIdentity(
  limb: IAutoMovieFootfallPattern["limbs"][number],
): string {
  return JSON.stringify([
    limb.bone,
    limb.localPoint,
    limb.contacts,
    limb.floorPoints,
  ]);
}
