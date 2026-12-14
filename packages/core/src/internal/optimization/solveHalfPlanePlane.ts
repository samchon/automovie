import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import type { IHalfPlanePlanar } from "./IHalfPlanePlanar";
import { planarDeterminant } from "./planarDeterminant";
import { solveHalfPlaneLine } from "./solveHalfPlaneLine";

/**
 * Solve the two-dimensional program over the disc and every half-plane.
 *
 * Finds the point nearest the preferred point, or furthest along it when
 * `directional`, and the half-plane it failed on, `lines.length` when none.
 */
export function solveHalfPlanePlane(
  lines: readonly IAutoMovieSolveHalfPlaneProgram.ILine[],
  radius: number,
  preferred: IAutoMovieSolveHalfPlaneProgram.IPoint,
  directional: boolean,
): IHalfPlanePlanar {
  const length: number = Math.hypot(preferred.x, preferred.y);
  let point: IAutoMovieSolveHalfPlaneProgram.IPoint = directional
    ? { x: preferred.x * radius, y: preferred.y * radius }
    : length > radius
      ? {
          x: (preferred.x / length) * radius,
          y: (preferred.y / length) * radius,
        }
      : { x: preferred.x, y: preferred.y };
  for (let i: number = 0; i < lines.length; ++i) {
    const line: IAutoMovieSolveHalfPlaneProgram.ILine = lines[i]!;
    if (
      planarDeterminant(line.direction, {
        x: line.point.x - point.x,
        y: line.point.y - point.y,
      }) > 0
    ) {
      const next: IAutoMovieSolveHalfPlaneProgram.IPoint | null =
        solveHalfPlaneLine(lines, i, radius, preferred, directional);
      if (next === null) return { failed: i, point };
      point = next;
    }
  }
  return { failed: lines.length, point };
}
