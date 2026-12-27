import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * A fixed root stops a blow only when no joint can carry it further.
 * The impact solver accounts for the locks and the mass on each moving link.
 */
export function stopsBlow(
  { fixed, rig }: IAutoMovieResolvedStaging["bodies"][number],
): boolean {
  return fixed &&
    !rig.coordinates.some(({ link, least, most }) => link >= 0 && least < most);
}
