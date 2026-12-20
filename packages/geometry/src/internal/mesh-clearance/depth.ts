import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";

/*
 * The triangle's depth at the given barycentric weights.
 */
export function depth(
  triangle: IProjectedClearanceTriangle,
  weights: number[],
): number {
  return (
    triangle.points[0]![2]! * weights[0]! +
    triangle.points[1]![2]! * weights[1]! +
    triangle.points[2]![2]! * weights[2]!
  );
}
