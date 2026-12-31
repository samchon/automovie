import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import {
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { integerSqrt } from "../exact-polynomials/motionKeyFraction/integerSqrt";
import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

// Area and reach times perimeter have the same scale on a common dyadic grid.
export function exactPlanarCentroid<X extends string | number, Y extends string | number>(
  points: readonly Readonly<Record<X | Y, number>>[], x: X, y: Y,
): [number, number, number] {
  const values: number[] = [];
  for (const p of points) values.push(p[x], p[y]);
  const grid = finiteBinary64Grid(values);
  let largest = 0;
  let reach = 0n;
  let area = 0n;
  let mx = 0n;
  let my = 0n;
  let sx = 0n;
  let sy = 0n;
  const squares: bigint[] = [];
  for (let i = 0; i < grid.length; i += 2) {
    const next = (i + 2) % grid.length;
    const ax = grid[i]!;
    const ay = grid[i + 1]!;
    const bx = grid[next]!;
    const by = grid[next + 1]!;
    if (abs(ax) > reach) {
      largest = i;
      reach = abs(ax);
    }
    if (abs(ay) > reach) {
      largest = i + 1;
      reach = abs(ay);
    }
    const cross = ax * by - ay * bx;
    area += cross;
    mx += (ax + bx) * cross;
    my += (ay + by) * cross;
    sx += ax;
    sy += ay;
    const dx = bx - ax;
    const dy = by - ay;
    squares.push(dx * dx + dy * dy);
  }
  if (reach === 0n) return [0, 0, 0];
  const unit = scaleMotionKeyFraction(toMotionKeyFraction(Math.abs(values[largest]!)), 1n, reach);
  const doubled = roundMotionKeyFraction(scaleMotionKeyFraction(multiplyMotionKeyFractions(unit, unit), area));
  if (flat(abs(area), reach, squares)) {
    const n = BigInt(points.length);
    return [roundMotionKeyFraction(scaleMotionKeyFraction(unit, sx, n)), roundMotionKeyFraction(scaleMotionKeyFraction(unit, sy, n)), doubled];
  }
  const divisor = 3n * area;
  return [roundMotionKeyFraction(scaleMotionKeyFraction(unit, mx, divisor)) + 0, roundMotionKeyFraction(scaleMotionKeyFraction(unit, my, divisor)) + 0, doubled];
}

function abs(value: bigint): bigint {
  return value < 0n ? -value : value;
}

function flat(area: bigint, reach: bigint, squares: readonly bigint[]): boolean {
  if (area === 0n) return true;
  const coefficient = toMotionKeyFraction(2 * nestedCoordinateRounding(1));
  const target = area * coefficient.denominator;
  const weight = reach * coefficient.numerator;
  // Enclose each length to one grid unit at the current precision. Equality
  // with a rational target needs all roots rational, since unlike square-free
  // radicals are linearly independent and every length has positive weight.
  for (let bits = 0n; ; bits = bits === 0n ? 32n : 2n * bits) {
    let low = 0n;
    let remainder = 0n;
    for (const square of squares) {
      const scaled = square << (2n * bits);
      const root = integerSqrt(scaled);
      low += root;
      if (root * root !== scaled) ++remainder;
    }
    const threshold = target << bits;
    if (threshold <= weight * low) return true;
    if (threshold > weight * (low + remainder)) return false;
  }
}
