import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Measures one stored quaternion.
 *
 * @returns The length, or `null` for one that names no rotation. Components near the
 *   largest double overflow it.
 */
export function quaternionLength(
  values: readonly number[],
  at: number,
): number | null {
  const length: number = AutoMovieGeometryMath.hypot(
    values[at]!,
    values[at + 1]!,
    values[at + 2]!,
    values[at + 3]!,
  );
  return length > 0 && length < Infinity ? length : null;
}
