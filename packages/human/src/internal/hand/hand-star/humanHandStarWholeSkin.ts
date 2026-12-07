import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandStarField,
} from "@automovie/interface";

import { humanHandStarStarPoint } from "./humanHandStarStarPoint";

/** Heel skin at a station and angle. */
export function humanHandStarWholeSkin(
  field: IAutoMovieHumanHandStarField,
  a: number,
  theta: number,
): AutoMovieVector3Tuple {
  const [b, c] = humanHandStarStarPoint(field, a, theta);
  return [a, b, c];
}
