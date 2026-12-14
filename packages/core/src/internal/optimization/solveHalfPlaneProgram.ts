import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { HALF_PLANE_UNIT_INSIDE } from "./HALF_PLANE_UNIT_INSIDE";
import { HALF_PLANE_UNIT_OUTSIDE } from "./HALF_PLANE_UNIT_OUTSIDE";
import type { IHalfPlanePlanar } from "./IHalfPlanePlanar";
import { relaxHalfPlanes } from "./relaxHalfPlanes";
import { solveHalfPlanePlane } from "./solveHalfPlanePlane";

/**
 * Find the disc point nearest a preferred point inside every half-plane.
 *
 * When none satisfies them all, returns the disc point violating the worst
 * least: the two- and three-dimensional programs of optimal reciprocal
 * collision avoidance (van den Berg, Guy, Lin and Manocha 2011, sections 5.2
 * and 5.3). A point `v` lies inside a half-plane when
 * `det(direction, point - v) <= 0`, on the direction's left. Half-planes are
 * added in their given order, Seidel's incremental algorithm made
 * deterministic.
 *
 * The first `hard` half-planes, the paper's obstacles, stay hard in the
 * fallback unless they leave no disc point between them, when every
 * half-plane is relaxed alike.
 *
 * @param radius The disc's radius about the origin.
 * @param hard Leading half-planes the fallback keeps, from 0 to their count.
 * @throws {Error} When the radius is not positive, `hard` is not a whole count
 *   within the half-planes, or a direction is not a unit vector.
 */
export function solveHalfPlaneProgram(
  lines: readonly IAutoMovieSolveHalfPlaneProgram.ILine[],
  radius: number,
  preferred: IAutoMovieSolveHalfPlaneProgram.IPoint,
  hard: number = 0,
): IAutoMovieSolveHalfPlaneProgram.IResult {
  if (radius <= 0)
    throw new Error(
      `solveAutoMovieHalfPlaneProgram: the radius ${radius} is not positive`,
    );
  if (hard < 0 || hard > lines.length)
    throw new Error(
      `solveAutoMovieHalfPlaneProgram: hard ${hard} is not a count within the ${lines.length} half-planes`,
    );
  // Every half-plane is admitted before any is used: its four values read
  // once each in order, with no record a half-plane.
  for (let i: number = 0; i < lines.length; ++i) {
    const line: IAutoMovieSolveHalfPlaneProgram.ILine = lines[i]!;

    // The squared length decides a direction plainly inside or outside the
    // unit band (its square lies within 1 - 2e-6 + 1e-12 to 1 + 2e-6 + 1e-12),
    // with room to spare for the rounding of either form; only a square near
    // the band's edge takes the length itself.
    const dx: number = line.direction.x;
    const dy: number = line.direction.y;
    const square: number = dx * dx + dy * dy;
    if (Math.abs(square - 1) < HALF_PLANE_UNIT_INSIDE) continue;
    if (
      Math.abs(square - 1) > HALF_PLANE_UNIT_OUTSIDE ||
      Math.abs(Math.hypot(dx, dy) - 1) > 1e-6
    )
      throw new Error(
        `solveAutoMovieHalfPlaneProgram: half-plane ${i}'s direction is not a unit vector`,
      );
  }
  const planar: IHalfPlanePlanar = solveHalfPlanePlane(
    lines,
    radius,
    preferred,
    false,
  );
  if (planar.failed >= lines.length)
    return { point: planar.point, feasible: true };
  return {
    point: relaxHalfPlanes(
      lines,
      planar.failed,
      radius,
      planar.point,
      planar.failed < hard ? 0 : hard,
    ),
    feasible: false,
  };
}
