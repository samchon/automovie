import type { IAutoMovieArcLengthJet } from "@automovie/interface";

import { arc } from "./arc";

export function publish(
  point: readonly number[],
  d1: readonly number[],
  d2: readonly number[],
): IAutoMovieArcLengthJet {
  const [tangent, curvature] = arc(d1, d2);
  return { point: [...point], tangent, curvature };
}
