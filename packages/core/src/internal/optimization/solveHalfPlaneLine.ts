import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { HALF_PLANE_PARALLEL_DETERMINANT } from "./HALF_PLANE_PARALLEL_DETERMINANT";
import { planarDeterminant } from "./planarDeterminant";
import { planarDot } from "./planarDot";
import { preparePointAlong } from "./preparePointAlong";

/**
 * Solve the one-dimensional program on line `index`; null when infeasible.
 *
 * Finds the line's point within the disc and the earlier half-planes nearest
 * the preferred point, or furthest along it when `directional`.
 */
export function solveHalfPlaneLine(
  lines: readonly IAutoMovieSolveHalfPlaneProgram.ILine[],
  index: number,
  radius: number,
  preferred: IAutoMovieSolveHalfPlaneProgram.IPoint,
  directional: boolean,
): IAutoMovieSolveHalfPlaneProgram.IPoint | null {
  const line: IAutoMovieSolveHalfPlaneProgram.ILine = lines[index]!;
  const dotProduct: number = planarDot(line.point, line.direction);
  const discriminant: number =
    dotProduct * dotProduct +
    radius * radius -
    planarDot(line.point, line.point);
  if (discriminant < 0) return null;
  const root: number = Math.sqrt(discriminant);
  let left: number = -dotProduct - root;
  let right: number = -dotProduct + root;
  for (let i: number = 0; i < index; ++i) {
    const other: IAutoMovieSolveHalfPlaneProgram.ILine = lines[i]!;
    const denominator: number = planarDeterminant(
      line.direction,
      other.direction,
    );
    const numerator: number = planarDeterminant(other.direction, {
      x: line.point.x - other.point.x,
      y: line.point.y - other.point.y,
    });
    if (Math.abs(denominator) <= HALF_PLANE_PARALLEL_DETERMINANT) {
      // Parallel lines: this one is wholly outside the other, or the other adds nothing.
      if (numerator < 0) return null;
      continue;
    }
    const t: number = numerator / denominator;
    if (denominator >= 0) right = Math.min(right, t);
    else left = Math.max(left, t);
    if (left > right) return null;
  }
  const along: (s: number) => IAutoMovieSolveHalfPlaneProgram.IPoint =
    preparePointAlong(line.point, line.direction);
  if (directional)
    return along(planarDot(preferred, line.direction) > 0 ? right : left);
  const t: number = planarDot(line.direction, {
    x: preferred.x - line.point.x,
    y: preferred.y - line.point.y,
  });
  return along(Math.min(right, Math.max(left, t)));
}
