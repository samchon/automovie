import type { IAutoMovieHumanShoulderCap } from "@automovie/interface";

import "../../../generation/anatomy/AutoMovieHumanArmPrior";
import { HUMAN_SHOULDER_CAP_STRETCH } from "./HUMAN_SHOULDER_CAP_STRETCH";

/**
 * The lateral extreme of the arm's horizontal ellipse at the centre's
 * height: the centre line's place plus the ellipse's lateral half size,
 * `R STRETCH`.
 *
 * @param edge The arm's edge data.
 * @returns The extreme's lateral place, mm.
 */
export function humanShoulderCapExtreme(edge: IAutoMovieHumanShoulderCap.IEdge): number {
  return edge.z + edge.radius * HUMAN_SHOULDER_CAP_STRETCH;
}
