import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Read the half extents of a shared part from its middle: the way to its furthest corner, and square to that
 * the furthest that it reaches.
 *
 * @param points Its corners in the plane of touch, two numbers each.
 * @param close Metres that count as no extent.
 */
export function spanSurfaceTouch(
  points: readonly number[],
  u: number,
  v: number,
  close: number,
): readonly (readonly [number, number])[] {
  let far: number = 0, du: number = 0, dv: number = 0;
  for (let i: number = 0; i < points.length; i += 2) {
    const reach: number = hypotBinary64(points[i]! - u, points[i + 1]! - v);
    if (reach <= far) continue;
    far = reach;
    du = points[i]! - u;
    dv = points[i + 1]! - v;
  }
  if (far <= close) return [];
  let wide: number = 0;
  for (let i: number = 0; i < points.length; i += 2)
    wide = Math.max(wide, Math.abs(du * (points[i + 1]! - v) - dv * (points[i]! - u)) / far);
  return wide <= close ? [[du, dv]] : [[du, dv], [-dv * wide / far, du * wide / far]];
}
