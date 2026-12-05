import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/AutoMovieHumanNativeSiteReaches";
import { humanNativeSiteReachesPositive } from "./humanNativeSiteReachesPositive";


type IShares = AutoMovieHumanNativeSiteReaches.IShares;

/**
 * The four reaches of a published depth and breadth, mm, split by the site's shares.
 *
 * @param depth The section's whole extent along `u`, mm.
 * @param breadth Its whole extent along `v`, mm.
 * @param shares The split about the centre.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A depth is the sum of the front and the back reach and a breadth of the two side reaches, by the calipers' definitions; the split is the stated share. Premise: both extents are measured in the section's own plane.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Four products.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive extents and shares outside (0, 1) are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States units, the chart's directions and what a share is a share of.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanNativeSiteReachesSplit(depth: number, breadth: number, shares: IShares): AutoMovieHumanNativeSiteReaches.IReaches {
  humanNativeSiteReachesPositive("the depth", depth);
  humanNativeSiteReachesPositive("the breadth", breadth);
  for (const share of [shares.front, shares.lateral]) if (share <= 0 || share >= 1) throw new Error("site reaches: a share must lie inside (0, 1)");
  return {
    front: depth * shares.front,
    back: depth * (1 - shares.front),
    lateral: breadth * shares.lateral,
    medial: breadth * (1 - shares.lateral),
  };
}
