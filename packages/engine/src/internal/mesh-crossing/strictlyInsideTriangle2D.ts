import { orient2d } from "../convex-hull/hullQueries/orient2d";

/**
 * Whether a flattened point lies strictly inside a flattened triangle.
 */
export function strictlyInsideTriangle2D(
  triangle: number[][],
  point: number[],
): boolean {
  const signs: number[] = [0, 1, 2].map((corner: number): number =>
    orient2d(triangle[corner]!, triangle[(corner + 1) % 3]!, point),
  );
  return (
    signs.every((value: number): boolean => value > 0) ||
    signs.every((value: number): boolean => value < 0)
  );
}
