import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/body/surface/AutoMovieHumanNativeSiteReaches";
import { humanNativeSiteReachesPositive } from "./humanNativeSiteReachesPositive";

/**
 * The four reaches of a published depth and breadth, mm, split by the site's shares.
 *
 * @param depth The section's whole extent along `u`, mm.
 * @param breadth Its whole extent along `v`, mm.
 * @param shares The split about the centre.
 */
export function humanNativeSiteReachesSplit(
  depth: number,
  breadth: number,
  shares: IShares,
): AutoMovieHumanNativeSiteReaches.IReaches {
  humanNativeSiteReachesPositive("the depth", depth);
  humanNativeSiteReachesPositive("the breadth", breadth);
  for (const share of [shares.front, shares.lateral])
    if (
    share <= 0 ||
    share >= 1
  )
    throw new Error("site reaches: a share must lie inside (0, 1)");
  return {
    front: depth * shares.front,
    back: depth * (1 - shares.front),
    lateral: breadth * shares.lateral,
    medial: breadth * (1 - shares.lateral),
  };
}

type IShares = AutoMovieHumanNativeSiteReaches.IShares;
