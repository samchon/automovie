import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { add } from "../../curve/engineCurveMath64/add";
import { scale } from "../../curve/engineCurveMath64/scale";

/** Average a point list. */
export function centroid(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = points.reduce(
    (
      a: AutoMovieVector3Tuple,
      p: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => add(a, p),
    [0, 0, 0],
  );
  return scale(sum, 1 / points.length);
}
