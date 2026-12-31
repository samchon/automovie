import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

/**
 * Bound in radians the twist that one double reflection adds along a curve whose
 * derivative is quadratic, at the end of the piece and at every station inside it.
 *
 * The reflections equal parallel transport along two great circles. The twist is
 * the difference of two areas on the sphere, each measured from the great circle
 * between the end tangents: one to the tangent's own path, one to the reflected
 * tangent. The derivative's Bernstein controls enclose both areas in one
 * interval, whose width is returned. Infinity means that the controls do not
 * prove a regular tangent.
 *
 * @reference [Wang, Jüttler, Zheng and Liu, Computation of Rotation Minimizing Frames](https://doi.org/10.1145/1330511.1330513): double reflection method
 */
export function boundReflectionTwist(
  first: AutoMovieVector3Tuple,
  middle: AutoMovieVector3Tuple,
  last: AutoMovieVector3Tuple,
): number {
  const { cross, dot, sub } = AutoMovieGeometrySolidVector;
  const size: number = Math.max(...[...first, ...middle, ...last].map(Math.abs));
  if (size <= 0) return Infinity;
  const scaled = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    [x / size, y / size, z / size];
  const a: AutoMovieVector3Tuple = scaled(first);
  const b: AutoMovieVector3Tuple = scaled(middle);
  const c: AutoMovieVector3Tuple = scaled(last);
  const longest: number = Math.max(dot(a, a), dot(b, b), dot(c, c));
  const least: number = Math.min(
    dot(a, a), dot(b, b), dot(c, c), dot(a, b), dot(b, c), dot(a, c),
  );
  if (least <= 0) return Infinity;
  // Differences keep the determinant's low bits where the controls nearly agree.
  const volume: number =
    Math.abs(dot(a, cross(sub(b, a), sub(c, a)))) / (longest * Math.sqrt(longest));
  const share: number = least / longest;
  const cube: number = share * share * share;
  return (volume / 3) * (1 / cube - cube);
}
