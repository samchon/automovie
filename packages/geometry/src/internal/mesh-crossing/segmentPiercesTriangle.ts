import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { orient3d } from "../binary64/orient3d";
import { orient3dFilter } from "../binary64/orient3dFilter";
import { settledSide } from "./settledSide";

const SAFE_MIN: number = powerOfTwo(-250);
const SAFE_MAX: number = powerOfTwo(300);
const SAFE_VOL_MIN: number = powerOfTwo(-900);
const SAFE_VOL_MAX: number = powerOfTwo(950);

function unsafeCoord(v: number): boolean {
  if (v === 0) return false;
  const m: number = v < 0 ? -v : v;
  return !(m >= SAFE_MIN && m <= SAFE_MAX);
}

function unsafeVolume(v: number): boolean {
  const m: number = v < 0 ? -v : v;
  return !(m >= SAFE_VOL_MIN && m <= SAFE_VOL_MAX);
}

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
 * When any coordinate or volume leaves the binary64 normal range, all five
 * volumes are evaluated on one shared `finiteBinary64Grid` so their ratios keep
 * their exact common scale.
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
  if (
    unsafeCoord(origin[0]!) || unsafeCoord(origin[1]!) || unsafeCoord(origin[2]!) ||
    unsafeCoord(target[0]!) || unsafeCoord(target[1]!) || unsafeCoord(target[2]!) ||
    unsafeCoord(a[0]!) || unsafeCoord(a[1]!) || unsafeCoord(a[2]!) ||
    unsafeCoord(b[0]!) || unsafeCoord(b[1]!) || unsafeCoord(b[2]!) ||
    unsafeCoord(c[0]!) || unsafeCoord(c[1]!) || unsafeCoord(c[2]!)
  )
    return segmentPiercesTriangleExact(origin, target, a, b, c, tolerance, acceptPoint);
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
  if (
    unsafeVolume(from) ||
    unsafeVolume(to) ||
    unsafeVolume(first) ||
    unsafeVolume(second) ||
    unsafeVolume(third)
  )
    return segmentPiercesTriangleExact(origin, target, a, b, c, tolerance, acceptPoint);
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

/** Exact common-grid evaluation preserving exact volume ratios across arbitrary exponents. */
function segmentPiercesTriangleExact(
  origin: readonly number[],
  target: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  tolerance: number,
  acceptPoint?: (point: readonly number[]) => boolean,
): boolean {
  const coords: readonly number[] = [
    origin[0]!, origin[1]!, origin[2]!,
    target[0]!, target[1]!, target[2]!,
    a[0]!, a[1]!, a[2]!,
    b[0]!, b[1]!, b[2]!,
    c[0]!, c[1]!, c[2]!,
  ];
  for (let i: number = 0; i < 15; ++i) {
    if (!Number.isFinite(coords[i]!)) return false;
  }
  const g: bigint[] = finiteBinary64Grid(coords);
  const det = (ia: number, ib: number, ic: number, id: number): bigint => {
    const dx: bigint = g[id]!;
    const dy: bigint = g[id + 1]!;
    const dz: bigint = g[id + 2]!;
    const adx: bigint = g[ia]! - dx;
    const ady: bigint = g[ia + 1]! - dy;
    const adz: bigint = g[ia + 2]! - dz;
    const bdx: bigint = g[ib]! - dx;
    const bdy: bigint = g[ib + 1]! - dy;
    const bdz: bigint = g[ib + 2]! - dz;
    const cdx: bigint = g[ic]! - dx;
    const cdy: bigint = g[ic + 1]! - dy;
    const cdz: bigint = g[ic + 2]! - dz;
    return (
      adz * (bdx * cdy - cdx * bdy) +
      bdz * (cdx * ady - adx * cdy) +
      cdz * (adx * bdy - bdx * ady)
    );
  };
  const fromB: bigint = det(6, 9, 12, 0);
  const toB: bigint = det(6, 9, 12, 3);
  if (!((fromB > 0n && toB < 0n) || (fromB < 0n && toB > 0n))) return false;
  const firstB: bigint = det(0, 3, 9, 12);
  const secondB: bigint = det(0, 3, 12, 6);
  const thirdB: bigint = det(0, 3, 6, 9);
  if (
    !((firstB > 0n && secondB > 0n && thirdB > 0n) ||
    (firstB < 0n && secondB < 0n && thirdB < 0n))
  )
    return false;
  const absBig = (v: bigint): bigint => (v < 0n ? -v : v);
  const absFrom: bigint = absBig(fromB);
  const absSpan: bigint = absFrom + absBig(toB);
  const share: number = roundDyadicQuotient(
    { significand: absFrom, exponent: 0 },
    { significand: absSpan, exponent: 0 },
  );
  if (tolerance > 0) {
    if (share <= tolerance || share >= 1 - tolerance) return false;
    const absFirst: bigint = absBig(firstB);
    const absSecond: bigint = absBig(secondB);
    const absThird: bigint = absBig(thirdB);
    const absSum: bigint = absFirst + absSecond + absThird;
    const den = { significand: absSum, exponent: 0 } as const;
    if (
      roundDyadicQuotient({ significand: absFirst, exponent: 0 }, den) <= tolerance ||
      roundDyadicQuotient({ significand: absSecond, exponent: 0 }, den) <= tolerance ||
      roundDyadicQuotient({ significand: absThird, exponent: 0 }, den) <= tolerance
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
