import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, length, subtract } from "../vectors/vector3";

/** Distance of a point from the line through two others, or from both where they are one place. */
export function measureChordMiss(
  point: IAutoMovieVector3,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number {
  const chord: IAutoMovieVector3 = subtract(to, from);
  const way: IAutoMovieVector3 = subtract(point, from);
  const size: number = length(chord);
  return size === 0 ? length(way) : length(cross(way, chord)) / size;
}
