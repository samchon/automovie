import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * The curvature toward the inside at a junction, 1/mm.
 *
 * @param p The junction's place in the section's plane.
 * @param tangent Its unit tangent in the sense the ring runs.
 * @param neighbours The two guide points next to it on the ring.
 */
export function humanFootJunctionCurvature(
  p: AutoMovieVector2Tuple,
  tangent: AutoMovieVector2Tuple,
  neighbours: AutoMovieVector2Tuple[],
): number {
  const values: number[] = neighbours
    .map((q: AutoMovieVector2Tuple): number => {
      const d: AutoMovieVector2Tuple = [q[0] - p[0], q[1] - p[1]];
      const a: number = Math.abs(d[0] * tangent[0] + d[1] * tangent[1]);
      const b: number = Math.abs(d[0] * tangent[1] - d[1] * tangent[0]);

      // The ellipse's vertex while the neighbour lies far along, else the
      // circle tangent here through it; both 1 / a at a = b.
      if (a >= b) return a > EPSILON ? b / (a * a) : 0;

      return b > EPSILON ? (2 * b) / (a * a + b * b) : 0;
    })
    .filter((v: number): boolean => Math.abs(v) !== Infinity);

  return values.length
    ? values.reduce((s: number, v: number): number => s + v, 0) /
        values.length
    : 0;
}

/**
 * An along distance below which a neighbour gives no ellipse, mm.
 */
const EPSILON: number = 1e-6;
