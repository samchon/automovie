import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/**
 * Solve two nonparallel support equations. When either product difference
 * loses its leading bits or its exponent range, form both Cramer quotients
 * on one grid. The grid scale cancels between numerator and denominator.
 */
export function supportCrossing(
  [a, b]: readonly [number, number],
  [c, d]: readonly [number, number],
  u: number,
  v: number,
): [number, number] | null {
  const p = a * d, q = b * c;
  const r = u * d, s = b * v;
  const t = a * v, w = u * c;
  if (resolved(p, q) && resolved(r, s) && resolved(t, w)) {
    const x = (r - s) / (p - q), z = (t - w) / (p - q);
    if (Math.abs(x) >= MINIMUM_NORMAL_BINARY64 && Math.abs(z) >= MINIMUM_NORMAL_BINARY64)
      return [x, z];
  }
  const grid = finiteBinary64Grid([a, b, c, d, u, v]);
  const det = grid[0]! * grid[3]! - grid[1]! * grid[2]!;
  const denominator = { significand: det < 0n ? -det : det, exponent: 0 };
  function divide(value: bigint): number {
    if (value === 0n) return 0;
    const magnitude = roundDyadicQuotient(
      { significand: value < 0n ? -value : value, exponent: 0 },
      denominator,
    );
    return (value < 0n) === (det < 0n) ? magnitude : -magnitude;
  }
  const first = grid[4]! * grid[3]! - grid[1]! * grid[5]!;
  const second = grid[0]! * grid[5]! - grid[4]! * grid[2]!;
  const x = divide(first), z = divide(second);
  if ((x === 0 && first !== 0n) || (z === 0 && second !== 0n)) return null;
  return [x, z];
}

function resolved(a: number, b: number): boolean {
  const size = Math.abs(a) + Math.abs(b);
  return size >= 16 * MINIMUM_NORMAL_BINARY64 && Math.abs(a - b) > size / 16;
}
