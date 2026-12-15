import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/f1/AutoMovieHumanF1BreastProjection";
import { computeHumanBreastProjectionShift } from "../../trunk-connections/breast-projection/computeHumanBreastProjectionShift";

/** Delegate F1 breast projection anchor shift to `computeHumanBreastProjectionShift`. */
export function humanF1BreastProjectionShift(
  prepared: AutoMovieHumanF1BreastProjection.IPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return computeHumanBreastProjectionShift(prepared, lambda, axis);
}
