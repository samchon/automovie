import { sphereSeparationGrid } from "./sphereSeparationGrid";

/**
 * Compare the signed gaps of two sphere pairs on the same placements.
 *
 * A and C use the first placement. B and D use the second. Each local
 * centre starts at its scalar offset. Negate an inner radius for containment.
 *
 * @returns The sign of the gap of A and B less the gap of C and D.
 */
export function compareSphereSeparations(
  placedA: Float64Array,
  atA: number,
  placedB: Float64Array,
  atB: number,
  a: Float64Array,
  i: number,
  ra: number,
  b: Float64Array,
  j: number,
  rb: number,
  c: Float64Array,
  k: number,
  rc: number,
  d: Float64Array,
  l: number,
  rd: number,
): -1 | 0 | 1 {
  const first = sphereSeparationGrid(placedA, atA, placedB, atB, a, i, b, j, ra, rb);
  const second = sphereSeparationGrid(placedA, atA, placedB, atB, c, k, d, l, rc, rd);
  const scale: number = Math.min(first.scale, second.scale);
  const u: bigint = BigInt(first.scale - scale);
  const v: bigint = BigInt(second.scale - scale);
  const x: bigint = first.squared << (2n * u);
  const y: bigint = second.squared << (2n * v);
  const difference: bigint = (first.radius << u) - (second.radius << v);
  const order: bigint = difference < 0n ? -compare(y, x, -difference) : compare(x, y, difference);
  return order < 0n ? -1 : order > 0n ? 1 : 0;

  // Compare sqrt(left) with sqrt(right) + amount, both nonnegative.
  // Check the sign again before squaring away the remaining radical.
  function compare(left: bigint, right: bigint, amount: bigint): bigint {
    if (amount === 0n) return left - right;
    const square: bigint = amount * amount;
    const rest: bigint = left - right - square;
    return rest < 0n ? rest : rest * rest - 4n * square * right;
  }
}
