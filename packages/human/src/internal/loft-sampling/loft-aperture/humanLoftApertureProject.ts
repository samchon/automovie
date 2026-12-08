import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * In-plane coordinates `[lateral, up]` of a point.
 */
export function humanLoftApertureProject(
  lateral: Readonly<AutoMovieVector3Tuple>,
  up: Readonly<AutoMovieVector3Tuple>,
  p: Readonly<AutoMovieVector3Tuple>,
): [number, number] {
  return [
    p[0] * lateral[0] + p[1] * lateral[1] + p[2] * lateral[2],
    p[0] * up[0] + p[1] * up[1] + p[2] * up[2],
  ];
}
