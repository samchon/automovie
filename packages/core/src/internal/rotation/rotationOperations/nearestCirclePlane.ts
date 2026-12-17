import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { solveCirclePlane } from "./solveCirclePlane";

/**
 * The turn within limits that brings a point nearest to a plane, the smallest
 * one where several do.
 *
 * Takes {@link solveCirclePlane}'s exact turn where the limits hold one.
 * Elsewhere it minimizes the same residual as IK-Geo `a3a1675`
 * (`matlab/+subproblem/sp_4.m`, BSD-3-Clause), which turns on over a whole
 * circle. Over an interval the least value lies at a stationary turn or at an
 * end, the candidates `function_range` of SymPy `5a5360a0e5`
 * (`sympy/calculus/util.py`, BSD-3-Clause) compares.
 *
 * @param h The plane's unit normal.
 * @param p The point from the axis.
 * @param k The unit axis.
 * @param d The plane's distance along `h`.
 * @param limits Least and greatest turn, radians within [-2 pi, 2 pi].
 * @returns Radians within the limits.
 */
export function nearestCirclePlane(
  h: IAutoMovieVector3,
  p: IAutoMovieVector3,
  k: IAutoMovieVector3,
  d: number,
  limits: Readonly<{ min: number; max: number }>,
): number {
  const { min, max } = limits;
  const within = (turns: readonly number[]): number[] =>
    turns
      .flatMap((turn: number): number[] => [
        turn - 2 * Math.PI,
        turn,
        turn + 2 * Math.PI,
      ])
      .filter((turn: number): boolean => turn >= min && turn <= max);
  const least = (
    turns: readonly number[],
    cost: (turn: number) => number,
  ): number =>
    turns.reduce((best: number, turn: number): number =>
      cost(turn) < cost(best) ? turn : best,
    );
  const exact: number[] = within(solveCirclePlane(h, p, k, d));
  if (exact.length !== 0) return least(exact, Math.abs);
  const side: IAutoMovieVector3 = cross(k, p);
  const sine: number = dot(h, side);
  const cosine: number = -dot(h, cross(k, side));
  const b: number = d - dot(h, k) * dot(k, p);
  const top: number = Math.atan2(sine, cosine);
  return least(
    // The smallest turn comes first, for a point that no turn moves.
    [
      Math.min(max, Math.max(min, 0)),
      min,
      max,
      ...within([top, top + Math.PI]),
    ],
    (turn: number): number =>
      Math.abs(sine * Math.sin(turn) + cosine * Math.cos(turn) - b),
  );
}
