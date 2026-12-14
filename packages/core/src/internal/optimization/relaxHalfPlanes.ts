import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { HALF_PLANE_PARALLEL_DETERMINANT } from "./HALF_PLANE_PARALLEL_DETERMINANT";
import type { IHalfPlanePlanar } from "./IHalfPlanePlanar";
import { planarDeterminant } from "./planarDeterminant";
import { planarDot } from "./planarDot";
import { preparePointAlong } from "./preparePointAlong";
import { solveHalfPlanePlane } from "./solveHalfPlanePlane";

/**
 * Relax an infeasible program from the half-plane the planar solve failed on.
 *
 * Finds the disc point whose greatest signed distance into the half-planes is
 * least; each violated half-plane bounds the earlier ones by their bisector.
 * The first `hard` half-planes are carried unchanged, as the paper carries its
 * obstacles'.
 */
export function relaxHalfPlanes(
  lines: readonly IAutoMovieSolveHalfPlaneProgram.ILine[],
  begin: number,
  radius: number,
  start: IAutoMovieSolveHalfPlaneProgram.IPoint,
  hard: number,
): IAutoMovieSolveHalfPlaneProgram.IPoint {
  let point: IAutoMovieSolveHalfPlaneProgram.IPoint = start;
  let distance: number = 0;
  for (let i: number = begin; i < lines.length; ++i) {
    const line: IAutoMovieSolveHalfPlaneProgram.ILine = lines[i]!;
    if (
      planarDeterminant(line.direction, {
        x: line.point.x - point.x,
        y: line.point.y - point.y,
      }) <= distance
    )
      continue;
    const projected: IAutoMovieSolveHalfPlaneProgram.ILine[] = lines.slice(
      0,
      hard,
    );
    const along: (s: number) => IAutoMovieSolveHalfPlaneProgram.IPoint =
      preparePointAlong(line.point, line.direction);
    for (let j: number = hard; j < i; ++j) {
      const other: IAutoMovieSolveHalfPlaneProgram.ILine = lines[j]!;
      const determinant: number = planarDeterminant(
        line.direction,
        other.direction,
      );
      let at: IAutoMovieSolveHalfPlaneProgram.IPoint;
      if (Math.abs(determinant) <= HALF_PLANE_PARALLEL_DETERMINANT) {
        // Parallel: opposite directions bound nothing new; the same direction is already implied.
        if (planarDot(line.direction, other.direction) > 0) continue;
        at = {
          x: 0.5 * (line.point.x + other.point.x),
          y: 0.5 * (line.point.y + other.point.y),
        };
      } else
        at = along(
          planarDeterminant(other.direction, {
            x: line.point.x - other.point.x,
            y: line.point.y - other.point.y,
          }) / determinant,
        );
      const dx: number = other.direction.x - line.direction.x;
      const dy: number = other.direction.y - line.direction.y;
      const norm: number = Math.hypot(dx, dy);
      if (norm <= HALF_PLANE_PARALLEL_DETERMINANT) continue;
      projected.push({ point: at, direction: { x: dx / norm, y: dy / norm } });
    }
    const before: IAutoMovieSolveHalfPlaneProgram.IPoint = point;
    const solved: IHalfPlanePlanar = solveHalfPlanePlane(
      projected,
      radius,
      { x: -line.direction.y, y: line.direction.x },
      true,
    );
    // In principle the projected program cannot fail; a failure is rounding, and the point before it is kept.
    point = solved.failed < projected.length ? before : solved.point;
    distance = planarDeterminant(line.direction, {
      x: line.point.x - point.x,
      y: line.point.y - point.y,
    });
  }
  return point;
}
