import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLidOpening } from "./IHumanLidOpening";
import { placeHumanLidSections } from "./placeHumanLidSections";
import { prepareHumanLidCurves } from "./prepareHumanLidCurves";
import { prepareHumanRimDistance } from "./prepareHumanRimDistance";

/**
 * Transfer an edited lash line to the underlying cheek.
 *
 * Keep the analytic distance for a depth edit. When the projected rim
 * moves, the recess follows those actual sections, including the pupil
 * and the two shared canthi. Each lid still supplies its own breadth.
 */
export function fitHumanLidMargin(
  part: IHumanLidOpening,
  original?: IHumanLidOpening,
): ReturnType<typeof prepareHumanRimDistance> | undefined {
  const corner = (at: 0 | 1): AutoMovieVector3Tuple => {
    const first: AutoMovieVector3Tuple = part.margin(at, "upper");
    const second: AutoMovieVector3Tuple = part.margin(at, "lower");
    if (first.some((value, i) => value !== second[i]))
      throw new RangeError(`At canthus ${at} the two margins end at (${first}) and (${second}) mm. Expected a common endpoint.`);
    return first;
  };
  const medial: AutoMovieVector3Tuple = corner(0);
  const lateral: AutoMovieVector3Tuple = corner(1);
  if (lateral[0] <= medial[0])
    throw new RangeError(`The projected fissure spans ${lateral[0] - medial[0]} mm. Expected a positive span.`);
  const shares: readonly number[] = placeHumanLidSections(medial[0], lateral[0], prepareHumanLidCurves(false).station);
  let moved: boolean = !original;
  const project = (at: number, lid: "upper" | "lower", point: AutoMovieVector3Tuple): AutoMovieVector2Tuple => {
    if (!moved && original) {
      const [x, y] = original.margin(at, lid);
      moved = x !== point[0] || y !== point[1];
    }
    return [point[0], point[1]];
  };
  const ring: AutoMovieVector2Tuple[] = [project(0, "upper", medial)];
  for (const at of shares) ring.push(project(at, "upper", part.margin(at, "upper")));
  ring.push(project(1, "upper", lateral));
  for (let i = shares.length - 1; i >= 0; --i) {
    const at: number = shares[i]!;
    ring.push(project(at, "lower", part.margin(at, "lower")));
  }
  return moved ? prepareHumanRimDistance(ring) : undefined;
}
