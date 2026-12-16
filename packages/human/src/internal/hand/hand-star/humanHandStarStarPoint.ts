import type {
  IAutoMovieHumanHandStar,
  IAutoMovieHumanHandStarField,
} from "@automovie/interface";

import { humanHandStarSample } from "./humanHandStarSample";
import { humanHandStarSlice } from "./humanHandStarSlice";

/** A star's `[b, c]` at a station and polar angle, held past its ends. */
export function humanHandStarStarPoint(
  field: IAutoMovieHumanHandStarField,
  a: number,
  theta: number,
): IAutoMovieHumanHandStar.StarPointResult {
  return humanHandStarSample(humanHandStarSlice(field, a), theta);
}
