import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { addContourLoftVector, scaleContourLoftVector } from "../AutoMovieContourLoftCurves64Data";

/** Average a point list. */
export function centroid(
  points: AutoMovieVector3Tuple[],
): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = points.reduce(
    (
      a: AutoMovieVector3Tuple,
      p: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple => addContourLoftVector(a, p),
    [0, 0, 0],
  );
  return scaleContourLoftVector(sum, 1 / points.length);
}
