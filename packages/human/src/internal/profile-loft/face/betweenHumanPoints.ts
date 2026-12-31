import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The point at a share of the way from one point to another. */
export function betweenHumanPoints(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  share: number,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.combine([
    [1 - share, from],
    [share, to],
  ]);
}
