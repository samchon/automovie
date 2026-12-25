import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";

/**
 * The turns, radians in (-pi, pi], that bring a point onto a plane: every
 * `theta` with `h . rot(k, theta) p = d`.
 *
 * Follows subproblem 4, "Circle and plane", of IK-Geo `a3a1675`
 * (`matlab/+subproblem/sp_4.m`, BSD-3-Clause). For a circle that misses the
 * plane, `nearestCirclePlane` gives its least-squares answer.
 *
 * @reference [IK-Geo](https://github.com/rpiRobotics/ik-geo): the subproblem of a
 * circle and a plane
 * @param h The plane's unit normal.
 * @param p The point from the axis.
 * @param k The unit axis.
 * @param d The plane's distance along `h`.
 * @returns Two turns, one where the circle only touches the plane, or none where
 *   it misses the plane or every turn gives the same distance.
 */
export function solveCirclePlane(
  h: IAutoMovieVector3,
  p: IAutoMovieVector3,
  k: IAutoMovieVector3,
  d: number,
): number[] {
  const side: IAutoMovieVector3 = cross(k, p);
  const sine: number = dot(h, side);
  const cosine: number = -dot(h, cross(k, side));
  const b: number = d - dot(h, k) * dot(k, p);
  const square: number = sine * sine + cosine * cosine;
  if (square === 0 || square < b * b) return [];
  const xi: number = Math.sqrt(square - b * b);
  const first: number = atan2Binary64(
    sine * b + xi * cosine,
    cosine * b - xi * sine,
  );
  if (xi === 0) return [first];
  return [first, atan2Binary64(sine * b - xi * cosine, cosine * b + xi * sine)];
}
