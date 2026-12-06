import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * Floating distance proposes a probe only; witness checks decide the
 * represented corridor.
 */
export function probeSolidMeshDistance(
  point: Readonly<AutoMovieVector2Tuple>,
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): number {
  const dx: number = b[0] - a[0];
  const dy: number = b[1] - a[1];
  const length: number = Math.hypot(dx, dy);
  const x: number = point[0] - a[0];
  const y: number = point[1] - a[1];
  const at: number = Math.max(
    0,
    Math.min(length, x * (dx / length) + y * (dy / length)),
  );
  return Math.hypot(x - at * (dx / length), y - at * (dy / length));
}
