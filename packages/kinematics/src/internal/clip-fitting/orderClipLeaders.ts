import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";

/**
 * List the coordinates of a rig that always follow others, each behind all that leads it.
 *
 * Read in this order, one pass gives every follower its value, also where one leads the next.
 */
export function orderClipLeaders(
  rig: Pick<IAutoMovieResolvedRig, "couplings">,
): readonly ILedCoordinate[] {
  const stated: readonly ILedCoordinate[] = listLedCoordinates(rig);
  const byFollower = new Map(
    stated.map((entry, index) => [entry.follower, { entry, index }]),
  );
  const ordered: Set<ILedCoordinate> = new Set();
  const seen: Set<ILedCoordinate> = new Set();
  const visit = (one: ILedCoordinate): void => {
    if (seen.has(one)) return;
    seen.add(one);
    const sources = Array.from(one.leaders).flatMap((leader) => {
      const found = byFollower.get(leader);
      return found ? [found] : [];
    });
    for (const { entry } of sources.sort((a, b) => a.index - b.index))
      visit(entry);
    ordered.add(one);
  };
  stated.forEach(visit);
  return [...ordered];
}
