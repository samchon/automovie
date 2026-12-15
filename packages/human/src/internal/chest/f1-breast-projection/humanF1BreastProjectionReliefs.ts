import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/f1/AutoMovieHumanF1BreastProjection";
import { buildHumanBreastProjectionReliefs } from "../../trunk-connections/breast-projection/buildHumanBreastProjectionReliefs";

/** Delegate F1 breast projection relief scaling to `buildHumanBreastProjectionReliefs`. */
export function humanF1BreastProjectionReliefs(
  prepared: AutoMovieHumanF1BreastProjection.IPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief[] {
  return buildHumanBreastProjectionReliefs(prepared, lambda, axis);
}
