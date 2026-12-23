import { settledSide } from "./settledSide";

/**
 * Whether a triangle's plane holds three points, within the rounding of the
 * coordinates.
 *
 * A point and a triangle span a volume. Moving a corner by the rounding along
 * an axis changes six times that volume by the rounding times one component of
 * the opposite face's normal, so a volume no larger than the rounding times all
 * components of all four faces is what a flat figure can show.
 *
 * @param rounding Largest error of one coordinate in metres.
 */
export function triangleHoldsPlane(
  triangle: readonly (readonly number[])[],
  points: readonly (readonly number[])[],
  rounding: number,
): boolean {
  const a: readonly number[] = triangle[0]!;
  const b: readonly number[] = triangle[1]!;
  const c: readonly number[] = triangle[2]!;
  const own: number = faceSize(a, b, c);
  return points.every(
    (point: readonly number[]): boolean =>
      Math.abs(settledSide(triangle, point)) <=
      rounding *
        (own +
          faceSize(a, b, point) +
          faceSize(b, c, point) +
          faceSize(c, a, point)),
  );
}

/** Sum of the absolute components of a triangle's doubled area normal. */
function faceSize(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
): number {
  const ux: number = b[0]! - a[0]!;
  const uy: number = b[1]! - a[1]!;
  const uz: number = b[2]! - a[2]!;
  const vx: number = c[0]! - a[0]!;
  const vy: number = c[1]! - a[1]!;
  const vz: number = c[2]! - a[2]!;
  return (
    Math.abs(uy * vz - uz * vy) +
    Math.abs(uz * vx - ux * vz) +
    Math.abs(ux * vy - uy * vx)
  );
}
