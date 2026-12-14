import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

/** Determinant of two plane vectors, `a.x b.y - a.y b.x`. */
export function planarDeterminant(
  a: IAutoMovieSolveHalfPlaneProgram.IPoint,
  b: IAutoMovieSolveHalfPlaneProgram.IPoint,
): number {
  return a.x * b.y - a.y * b.x;
}
