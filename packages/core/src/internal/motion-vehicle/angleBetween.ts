/**
 * The signed angle from the direction (ax, ay) to (bx, by), in (−π, π].
 */
export function angleBetween(
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
}
