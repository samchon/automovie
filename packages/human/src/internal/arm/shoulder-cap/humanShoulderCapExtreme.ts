import type { IAutoMovieHumanShoulderCap } from "@automovie/interface";

import type { IHumanArmRootCut } from "../arm-root-oval/IHumanArmRootCut";
import { humanArmRootCut } from "../arm-root-oval/humanArmRootCut";

/**
 * The lateral support of the horizontal cut at the humeral centre.
 *
 * @param edge The arm's edge data.
 * @param cut The same arm's precomputed drift and ellipse factors.
 * @returns The extreme's lateral place, mm.
 */
export function humanShoulderCapExtreme(
  edge: IAutoMovieHumanShoulderCap.IEdge,
  cut: IHumanArmRootCut = humanArmRootCut(edge.humerus),
): number {
  const extreme: number = edge.z + edge.radius * cut.stretch;
  if (!(edge.radius > 0) || !Number.isFinite(extreme))
    throw new RangeError("The arm needs a positive radius and a finite lateral support");
  return extreme;
}
