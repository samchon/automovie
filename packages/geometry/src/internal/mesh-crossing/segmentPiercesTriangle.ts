import { orient3d } from "../binary64/orient3d";
import { orient3dFilter } from "../binary64/orient3dFilter";
import { settledSide } from "./settledSide";

/**
 * Whether the open segment from `origin` to `target` passes strictly through
 * the triangle's interior.
 *
 * It does exactly when its ends lie on opposite sides of the plane and the line
 * passes all three edges on the same side. Each side is the sign of a volume
 * that Shewchuk's predicate decides exactly, so the answer does not depend on
 * the size of the triangle or its distance from the origin. A segment that ends
 * on the surface, meets an edge, shares a corner or lies in the plane has a
 * volume of zero and passes through nothing.
 *
 * The same volumes are the shares of the meeting point along the segment and of
 * the three corners. `tolerance` narrows them: every share must exceed it.
 *
 * Signs that plain arithmetic settles are read first. Most pairs of a mesh are
 * refused by them, also where a corner lies exactly on the other plane.
 *
 * @param tolerance Share in [0, 0.5) that is still counted as contact.
 * @param acceptPoint Classifier of the meeting point, which may refuse it.
 * @param originSide The settled side of `origin`, zero when it is open.
 * @param targetSide The settled side of `target`, zero when it is open.
 */
export function segmentPiercesTriangle(
  origin: readonly number[],
  target: readonly number[],
  triangle: readonly (readonly number[])[],
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
  originSide: number = settledSide(triangle, origin),
  targetSide: number = settledSide(triangle, target),
): boolean {
  if (
    (originSide > 0 && targetSide > 0) ||
    (originSide < 0 && targetSide < 0)
  )
    return false;
  const a: readonly number[] = triangle[0]!;
  const b: readonly number[] = triangle[1]!;
  const c: readonly number[] = triangle[2]!;
  let first: number = orient3dFilter(origin, target, b, c);
  let second: number = orient3dFilter(origin, target, c, a);
  let third: number = orient3dFilter(origin, target, a, b);
  if (first * second < 0 || second * third < 0 || third * first < 0)
    return false;
  const from: number =
    originSide === 0 ? volumeOf(a, b, c, origin) : originSide;
  const to: number = targetSide === 0 ? volumeOf(a, b, c, target) : targetSide;
  if (!((from > 0 && to < 0) || (from < 0 && to > 0))) return false;
  if (first === 0) first = volumeOf(origin, target, b, c);
  if (second === 0) second = volumeOf(origin, target, c, a);
  if (third === 0) third = volumeOf(origin, target, a, b);
  if (
    !((first > 0 && second > 0 && third > 0) ||
    (first < 0 && second < 0 && third < 0))
  )
    return false;
  const share: number = from / (from - to);
  if (tolerance > 0) {
    if (share <= tolerance || share >= 1 - tolerance) return false;
    const least: number = tolerance * Math.abs(first + second + third);
    if (
      Math.abs(first) <= least ||
      Math.abs(second) <= least ||
      Math.abs(third) <= least
    )
      return false;
  }
  return (
    acceptPoint === undefined ||
    acceptPoint([
      origin[0]! + share * (target[0]! - origin[0]!),
      origin[1]! + share * (target[1]! - origin[1]!),
      origin[2]! + share * (target[2]! - origin[2]!),
    ])
  );
}

/** Six times the volume of a tetrahedron, with an exact sign. */
function volumeOf(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): number {
  return orient3d(
    a[0]!,
    a[1]!,
    a[2]!,
    b[0]!,
    b[1]!,
    b[2]!,
    c[0]!,
    c[1]!,
    c[2]!,
    d[0]!,
    d[1]!,
    d[2]!,
  );
}
