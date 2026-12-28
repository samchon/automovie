import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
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
 * A witness or a nonzero margin needs their ratios as well. Use a common
 * integer grid then, so neither endpoint is obtained by subtraction from one.
 *
 * @reference [Shewchuk](https://www.cs.cmu.edu/~quake/robust.html) adaptive orientation predicates.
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
  acceptPoint?: (point: readonly number[], shares: readonly number[]) => boolean,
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
  const from: number =
    originSide === 0 ? volumeOf(a, b, c, origin) : originSide;
  if (from === 0) return false;
  const to: number = targetSide === 0 ? volumeOf(a, b, c, target) : targetSide;
  if (!((from > 0 && to < 0) || (from < 0 && to > 0))) return false;
  let first: number = orient3dFilter(origin, target, b, c);
  let second: number = orient3dFilter(origin, target, c, a);
  let third: number = orient3dFilter(origin, target, a, b);
  if (Math.min(first, second, third) < 0 && Math.max(first, second, third) > 0)
    return false;
  if (first === 0) first = volumeOf(origin, target, b, c);
  if (second === 0) second = volumeOf(origin, target, c, a);
  if (third === 0) third = volumeOf(origin, target, a, b);
  if (
    !((first > 0 && second > 0 && third > 0) ||
    (first < 0 && second < 0 && third < 0))
  )
    return false;
  if (tolerance === 0 && !acceptPoint) return true;
  return segmentPiercesTriangleExact(
    origin,
    target,
    a,
    b,
    c,
    tolerance,
    acceptPoint,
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
  acceptPoint?: (point: readonly number[], shares: readonly number[]) => boolean,
): boolean {
  const coords: readonly number[] = [
    origin[0]!,
    origin[1]!,
    origin[2]!,
    target[0]!,
    target[1]!,
    target[2]!,
    a[0]!,
    a[1]!,
    a[2]!,
    b[0]!,
    b[1]!,
    b[2]!,
    c[0]!,
    c[1]!,
    c[2]!,
    1,
    tolerance,
  ];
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
  const firstB: bigint = det(0, 3, 9, 12);
  const secondB: bigint = det(0, 3, 12, 6);
  const thirdB: bigint = det(0, 3, 6, 9);
  const absBig = (v: bigint): bigint => (v < 0n ? -v : v);
  const from: bigint = absBig(toB);
  const to: bigint = absBig(fromB);
  const span: bigint = from + to;
  // The three edge determinants have one sign. Their magnitudes
  // sum to the same span as the two endpoint determinants.
  const weights: bigint[] = [
    from,
    to,
    absBig(firstB),
    absBig(secondB),
    absBig(thirdB),
  ];
  const unit: bigint = g[15]!;
  if (tolerance > 0 && weights.some((w) => w * unit <= g[16]! * span))
    return false;
  if (!acceptPoint) return true;
  const point: number[] = [];
  for (let axis: number = 0; axis < 3; ++axis) {
    const value: bigint = from * g[axis]! + to * g[axis + 3]!;
    const magnitude: number = ratio(absBig(value), span * unit);
    point.push(value < 0n ? -magnitude : magnitude);
  }
  return acceptPoint(
    point,
    weights.map((w) => ratio(w, span)),
  );

  function ratio(top: bigint, bottom: bigint): number {
    return roundDyadicQuotient(
      { significand: top, exponent: 0 },
      { significand: bottom, exponent: 0 },
    );
  }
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
