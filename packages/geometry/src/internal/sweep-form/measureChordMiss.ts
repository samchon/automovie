import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, dot, length, subtract } from "../vectors/vector3";

/**
 * Distance of a point from the chord between two others.
 *
 * A point beyond an end is measured from that end, because the drawn chord stops there. A curve
 * that runs back along its chord or past its end would otherwise seem to lie on it.
 */
export function measureChordMiss(
  point: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number {
  const chord: IAutoMovieVector3 = subtract(to, from);
  const way: IAutoMovieVector3 = subtract(point, from);
  if (dot(way, chord) <= 0) return length(way);
  const rest: IAutoMovieVector3 = subtract(point, to);
  if (dot(rest, chord) >= 0) return length(rest);
  return length(cross(way, chord)) / length(chord);
}
