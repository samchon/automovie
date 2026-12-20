import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

const orient2d = AutoMovieGeometryMath.orient2d;

/*
 * Barycentric weights of a projected point in a projected triangle.
 */
export function barycentric(
  triangle: IProjectedClearanceTriangle,
  p: number[],
): number[] {
  const a: number[] = triangle.points[0]!;
  const b: number[] = triangle.points[1]!;
  const c: number[] = triangle.points[2]!;
  const beta: number = orient2d(a, p, c) / triangle.area;
  const gamma: number = orient2d(a, b, p) / triangle.area;
  return [1 - beta - gamma, beta, gamma];
}
