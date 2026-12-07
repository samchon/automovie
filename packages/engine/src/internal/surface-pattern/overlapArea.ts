import type { IAutoMoviePatternPoint } from "@automovie/interface";

import { clipPatternPolygon } from "./clipPatternPolygon";
import { patternPolygonArea } from "./patternPolygonArea";

/*
 * The area two convex outlines share, the second canonical.
 */
export function overlapArea(
  subject: readonly IAutoMoviePatternPoint[],
  clipper: readonly IAutoMoviePatternPoint[],
): number {
  return patternPolygonArea(
    clipPatternPolygon(subject, clipper),
  );
}
