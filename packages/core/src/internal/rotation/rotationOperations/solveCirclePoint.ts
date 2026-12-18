import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";

/**
 * The turn, radians in [-pi, pi], that brings one point onto another, or as near
 * to it as a turn can: `theta` with `rot(k, theta) p1 = p2`.
 *
 * Follows subproblem 1, "Circle and point", of IK-Geo `a3a1675`
 * (`matlab/+subproblem/sp_1.m`, BSD-3-Clause).
 *
 * @param p1 The point turned, not along the axis.
 * @param p2 The point it goes to, not along the axis.
 * @param k The unit axis.
 */
export function solveCirclePoint(
  p1: IAutoMovieVector3,
  p2: IAutoMovieVector3,
  k: IAutoMovieVector3,
): number {
  const side: IAutoMovieVector3 = cross(k, p1);
  return Math.atan2(dot(side, p2), -dot(cross(k, side), p2));
}
