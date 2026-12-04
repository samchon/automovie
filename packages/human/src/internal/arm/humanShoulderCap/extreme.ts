import type { IAutoMovieHumanShoulderCap } from "@automovie/interface";
import "../../../generation/AutoMovieHumanArmPrior";

import { STRETCH } from "./STRETCH";

export function extreme(edge: IAutoMovieHumanShoulderCap.IEdge): number {
  return edge.z + edge.radius * STRETCH;
}
