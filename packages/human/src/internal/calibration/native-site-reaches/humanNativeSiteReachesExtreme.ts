import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/AutoMovieHumanNativeSiteReaches";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanNativeSiteReachesPositive } from "./humanNativeSiteReachesPositive";

/**
 * An extreme of a section moved from one set of reaches to another about the centre.
 *
 * @param point The extreme, a chart point, mm.
 * @param kind `u` for a front or back extreme, `v` for a side extreme.
 * @param centre The centre the reaches are measured from, a chart point, mm.
 * @param from The reaches the extreme was laid at.
 * @param to The reaches it is carried to.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The extreme's own coordinate, measured from the centre, takes the ratio of the reach on its side; its coordinate across takes the mean ratio of the two reaches across it, so an extreme that stands off the centre line keeps its share of the section's extent there. Premise: the extreme is the layout's `u` or `v` anchor, whose tangent the layout fixes by rule and an axis-aligned map keeps.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Two ratios, chosen by the extreme's kind and side.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No point of the section but an extreme is moved here, since a map with one ratio a side would crease the outline where the sides meet; nonpositive reaches are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and which coordinate takes which ratio.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one point.
 */
export function humanNativeSiteReachesExtreme(point: AutoMovieVector2Tuple, kind: "u" | "v", centre: AutoMovieVector2Tuple, from: AutoMovieHumanNativeSiteReaches.IReaches, to: AutoMovieHumanNativeSiteReaches.IReaches): AutoMovieVector2Tuple {
  for (const reaches of [from, to]) for (const name of ["front", "back", "lateral", "medial"] as const) humanNativeSiteReachesPositive("the " + name + " reach", reaches[name]);
  const [du, dv]: [number, number] = [
    point[0] - centre[0],
    point[1] - centre[1],
  ];
  const along: number = du >= 0 ? to.front / from.front : to.back / from.back;
  const across: number = dv >= 0
    ? to.lateral / from.lateral
    : to.medial / from.medial;
  const meanAlong: number = (to.front / from.front + to.back / from.back) / 2;
  const meanAcross: number = (to.lateral / from.lateral + to.medial / from.medial) / 2;
  return kind === "u"
    ? [centre[0] + du * along, centre[1] + dv * meanAcross]
    : [centre[0] + du * meanAlong, centre[1] + dv * across];
}
