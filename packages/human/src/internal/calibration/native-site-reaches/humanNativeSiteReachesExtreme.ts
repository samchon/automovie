import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { AutoMovieHumanNativeSiteReaches } from "../../../generation/body/surface/AutoMovieHumanNativeSiteReaches";
import { humanNativeSiteReachesPositive } from "./humanNativeSiteReachesPositive";

/**
 * An extreme of a section moved from one set of reaches to another about the centre.
 *
 * @param point The extreme, a chart point, mm.
 * @param kind `u` for a front or back extreme, `v` for a side extreme.
 * @param centre The centre the reaches are measured from, a chart point, mm.
 * @param from The reaches the extreme was laid at.
 * @param to The reaches it is carried to.
 */
export function humanNativeSiteReachesExtreme(
  point: AutoMovieVector2Tuple,
  kind: "u" | "v",
  centre: AutoMovieVector2Tuple,
  from: AutoMovieHumanNativeSiteReaches.IReaches,
  to: AutoMovieHumanNativeSiteReaches.IReaches,
): AutoMovieVector2Tuple {
  for (const reaches of [from, to])
    for (
    const name of
    ["front", "back", "lateral", "medial"] as const
  )
    humanNativeSiteReachesPositive("the " + name + " reach", reaches[name]);
  const [du, dv]: [number, number] = [
    point[0] - centre[0],
    point[1] - centre[1],
  ];
  const along: number = du >= 0 ? to.front / from.front : to.back / from.back;
  const across: number = dv >= 0
    ? to.lateral / from.lateral
    : to.medial / from.medial;
  const meanAlong: number = (to.front / from.front + to.back / from.back) / 2;
  const meanAcross: number = (to.lateral / from.lateral +
    to.medial / from.medial) /
    2;
  return kind === "u"
    ? [centre[0] + du * along, centre[1] + dv * meanAcross]
    : [centre[0] + du * meanAlong, centre[1] + dv * across];
}
