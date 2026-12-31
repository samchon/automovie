import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { sumCrossProducts } from "./sumCrossProducts";

/** Sum consecutive cross products relative to the first corner, optionally halving before rounding. */
export function sumDoubledArea<
  X extends string | number,
  Y extends string | number,
  Point extends Readonly<Record<X | Y, number>>,
>(points: readonly Point[], x: X, y: Y, halve: boolean = false): number {
  if (points.length < 3) return 0;

  const origin: Point = points[0]!;
  const centered: number = sumCrossProducts(points, x, y, origin[x], origin[y]);
  if (centered !== Infinity) return halve ? centered / 2 : centered;

  // The original dyadic coordinates also cover spans whose translations
  // overflow. One grid step squared is the unit of each determinant.
  const values: number[] = [];
  let least: number = Infinity;
  for (const point of points) {
    const a: number = point[x];
    const b: number = point[y];
    values.push(a, b);
    if (a !== 0) least = Math.min(least, Math.abs(a));
    if (b !== 0) least = Math.min(least, Math.abs(b));
  }
  if (least === Infinity) return 0;
  const grid: bigint[] = finiteBinary64Grid(values);
  let sum: bigint = 0n;
  for (let i: number = 0; i < grid.length; i += 2) {
    const next: number = (i + 2) % grid.length;
    sum += grid[i]! * grid[next + 1]! - grid[i + 1]! * grid[next]!;
  }
  if (sum === 0n) return 0;
  const exponent: number = 2 * decomposeFiniteBinary64(least).exponent - (halve ? 1 : 0);
  const magnitude: number = roundDyadicQuotient(
    { significand: sum < 0n ? -sum : sum, exponent },
    { significand: 1n, exponent: 0 },
  );
  // The public ring measure uses positive infinity as its overflow sentinel.
  return sum < 0n && magnitude < Infinity ? -magnitude : magnitude;
}
