import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanCanonicalDirection } from "./humanCanonicalDirection";

/** Transport a clinical point in millimetres to canonical metres at the same origin. */
export function humanCanonicalPoint(
  point: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const result: AutoMovieVector3Tuple = humanCanonicalDirection(point);
  result[0] /= 1000;
  result[1] /= 1000;
  result[2] /= 1000;
  return result;
}
