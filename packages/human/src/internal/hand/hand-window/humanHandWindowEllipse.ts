import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * The elliptic bump over a plane: `(1 - u^2 - v^2)^3`, zero outside the unit
 * disc, for a mass whose footprint is an ellipse of half extents `(a, b)` in
 * `(u, v) = (s / a, t / b)`.
 *
 * @param u First coordinate over its half extent.
 * @param v Second coordinate over its half extent.
 */
export function humanHandWindowEllipse(u: number, v: number): number {
  const q: number = 1 - u * u - v * v;
  return q <= 0 ? 0 : AutoMovieGeometryMath.pow(q, 3);
}
