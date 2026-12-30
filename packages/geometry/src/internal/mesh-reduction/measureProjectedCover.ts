import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { gcd } from "../exact-polynomials/motionKeyFraction/gcd";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";

/**
 * Subtract projected triangles without rounding any intersection.
 *
 * Each retained mask lifts along the omitted axis to its target triangle.
 * The distance between that lift and the source plane is the absolute value
 * of an affine function, bounded by its maximum at the three mask corners.
 */
export function measureProjectedCover(
  source: readonly number[],
  positions: ArrayLike<number>,
  vertices: Int32Array,
  candidates: readonly number[],
  drop: number,
  error: number,
  record: (triangle: number) => void,
): number {
  if (candidates.length === 0) return Infinity;
  type Point = readonly [x: bigint, y: bigint, weight: bigint];
  const values: number[] = [...source, 1];
  for (const face of candidates)
    for (let i: number = 0; i < 3; ++i) {
      const offset: number = 3 * vertices[3 * face + i]!;
      values.push(positions[offset]!, positions[offset + 1]!, positions[offset + 2]!);
    }
  const grid: bigint[] = finiteBinary64Grid(values);
  const x: number = (drop + 1) % 3;
  const y: number = (drop + 2) % 3;
  const at = (i: number): Point => [grid[i + x]! - grid[x]!, grid[i + y]! - grid[y]!, 1n];
  const a: Point = at(0);
  const b: Point = at(3);
  const c: Point = at(6);
  const nz: bigint = b[0] * c[1] - b[1] * c[0];
  if (nz === 0n) return Infinity;
  const bz: bigint = grid[3 + drop]! - grid[drop]!;
  const cz: bigint = grid[6 + drop]! - grid[drop]!;
  const nx: bigint = b[1] * cz - bz * c[1];
  const ny: bigint = bz * c[0] - b[0] * cz;
  const denominator: bigint = (nz < 0n ? -nz : nz) * grid[9]!;

  function side(p: Point, q: Point, r: Point): bigint {
    return (p[1] * q[2] - p[2] * q[1]) * r[0] +
      (p[2] * q[0] - p[0] * q[2]) * r[1] +
      (p[0] * q[1] - p[1] * q[0]) * r[2];
  }
  function hasArea(poly: readonly Point[]): boolean {
    for (let j: number = 2; j < poly.length; ++j)
      if (side(poly[0]!, poly[j - 1]!, poly[j]!) !== 0n) return true;
    return false;
  }
  // Compute each crossing once for both pieces. Remove the common factor
  // so repeated clips do not multiply denominators without bound.
  function split(poly: readonly Point[], p: Point, q: Point): [Point[], Point[]] {
    const inside: Point[] = [];
    const outside: Point[] = [];
    let last: Point = poly[poly.length - 1]!;
    let previous: bigint = side(p, q, last);
    for (const current of poly) {
      const value: bigint = side(p, q, current);
      if ((value < 0n && previous > 0n) || (value > 0n && previous < 0n)) {
        const u: bigint = previous * current[0] - value * last[0];
        const v: bigint = previous * current[1] - value * last[1];
        const w: bigint = previous * current[2] - value * last[2];
        const divisor: bigint = (w < 0n ? -1n : 1n) * gcd(gcd(u, v), w);
        const hit: Point = [u / divisor, v / divisor, w / divisor];
        inside.push(hit);
        outside.push(hit);
      }
      if (value >= 0n) inside.push(current);
      if (value <= 0n) outside.push(current);
      last = current;
      previous = value;
    }
    return [inside, outside];
  }

  let remaining: Point[][] = [[a, b, c]];
  let maximum: number = 0;
  const used: number[] = [];
  for (let i: number = 0; i < candidates.length; ++i) {
    const base: number = 10 + 9 * i;
    const ring: Point[] = [at(base), at(base + 3), at(base + 6)];
    const orientation: bigint = side(ring[0]!, ring[1]!, ring[2]!);
    if (orientation === 0n) continue;
    if (orientation < 0n) ring.reverse();
    let numerator: bigint = 0n;
    for (let j: number = base; j < base + 9; j += 3) {
      const offset: bigint = nx * (grid[j + x]! - grid[x]!) +
        ny * (grid[j + y]! - grid[y]!) + nz * (grid[j + drop]! - grid[drop]!);
      if (offset > numerator) numerator = offset;
      if (-offset > numerator) numerator = -offset;
    }
    const distance: number = roundMotionKeyFraction({ numerator, denominator }, 1);
    if (distance > error) continue;
    const next: Point[][] = [];
    let covered: boolean = false;
    for (const poly of remaining) {
      const parts: Point[][] = [];
      let inside: Point[] = poly;
      for (let e: number = 0; e < 3 && inside.length >= 3; ++e) {
        const [part, outside] = split(inside, ring[e]!, ring[(e + 1) % 3]!);
        if (hasArea(outside)) parts.push(outside);
        inside = part;
      }
      if (hasArea(inside)) {
        covered = true;
        next.push(...parts);
      } else next.push(poly);
      // Leave a fragmented cover to the bounded subdivision pass.
      if (next.length > 256) return Infinity;
    }
    if (covered) {
      used.push(candidates[i]!);
      maximum = Math.max(maximum, distance);
    }
    if (next.length === 0) {
      for (const face of used) record(face);
      return maximum;
    }
    remaining = next;
  }
  return Infinity;
}
