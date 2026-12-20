import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

/** Prepare `a + s b`. */
export function preparePointAlong(
  a: IAutoMovieSolveHalfPlaneProgram.IPoint,
  b: IAutoMovieSolveHalfPlaneProgram.IPoint,
): (s: number) => IAutoMovieSolveHalfPlaneProgram.IPoint {
  return (s: number): IAutoMovieSolveHalfPlaneProgram.IPoint => ({
    x: a.x + s * b.x,
    y: a.y + s * b.y,
  });
}
