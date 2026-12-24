import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The part of v square to unit n. */
export function humanNeutralTurnPerpendicular(
  v: AutoMovieVector3Tuple,
  n: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.sub(
    v,
    AutoMovieGeometrySolidVector.scale(
      n,
      AutoMovieGeometrySolidVector.dot(v, n),
    ),
  );
}
