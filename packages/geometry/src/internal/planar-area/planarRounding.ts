import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

/**
 * Rounding of plan points that came through nested frames, in the unit of
 * their coordinates. Two of them no farther apart are one place.
 */
export function planarRounding<
  X extends string | number,
  Y extends string | number,
>(
  points: readonly Readonly<Record<X | Y, number>>[],
  x: X,
  y: Y,
): number {
  let reach: number = 0;
  for (const point of points)
    reach = Math.max(reach, Math.abs(point[x]), Math.abs(point[y]));
  return nestedCoordinateRounding(reach);
}
