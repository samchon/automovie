import type { AutoMovieVector3Tuple, IAutoMovieHumanHandStarField } from "@automovie/interface";

import { starPoint } from "./starPoint";

export function wholeSkin(
  field: IAutoMovieHumanHandStarField,
  a: number,
  theta: number,
): AutoMovieVector3Tuple {
  const [b, c] = starPoint(field, a, theta);
  return [a, b, c];
}
