import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

/** Dot product of two plane vectors. */
export function planarDot(
  a: IAutoMovieSolveHalfPlaneProgram.IPoint,
  b: IAutoMovieSolveHalfPlaneProgram.IPoint,
): number {
  return a.x * b.x + a.y * b.y;
}
