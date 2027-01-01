import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/**
 * Measure twice a planar triangle's signed area with ordinary binary64
 * rounding. Resolve range loss before subtracting the products.
 *
 * @param a The first point, `[x, y]`.
 * @param b The second point, `[x, y]`.
 * @param c The third point, `[x, y]`.
 * @returns `(b - a) x (c - a)`.
 */
export function orient2d(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
): number {
  const ax = a[0]!, ay = a[1]!, bx = b[0]!, by = b[1]!, cx = c[0]!, cy = c[1]!;
  const ux = bx - ax, uy = by - ay, vx = cx - ax, vy = cy - ay;
  // Avoid multiplying an overflowed span by zero or subtracting two infinities.
  if (!overflowsBinary64(ux) && !overflowsBinary64(uy) &&
      !overflowsBinary64(vx) && !overflowsBinary64(vy)) {
    const left = ux * vy;
    const right = uy * vx;
    if (!overflowsBinary64(left) && !overflowsBinary64(right)) {
      const area = left - right;
      // Rounded products of opposite signs can overflow only at subtraction.
      const tinyLeft = ux !== 0 && vy !== 0 && Math.abs(left) < MINIMUM_NORMAL_BINARY64;
      const tinyRight = uy !== 0 && vx !== 0 && Math.abs(right) < MINIMUM_NORMAL_BINARY64;
      if (!overflowsBinary64(area) && !tinyLeft && !tinyRight) return area;
    }
  }

  // A sign predicate alone would replace a small but representable area by one.
  const parts = [ax, ay, bx, by, cx, cy].map(decomposeFiniteBinary64);
  let common = Infinity;
  for (const { significand, exponent } of parts)
    if (significand !== 0n) common = Math.min(common, exponent);
  if (common === Infinity) return 0;
  const at = (i: number): bigint => {
    const { significand, exponent } = parts[i]!;
    return significand === 0n ? 0n : significand << BigInt(exponent - common);
  };
  const x = at(0), y = at(1);
  const exact = (at(2) - x) * (at(5) - y) - (at(3) - y) * (at(4) - x);
  if (exact === 0n) return 0;
  const magnitude = roundDyadicQuotient(
    { significand: exact < 0n ? -exact : exact, exponent: 2 * common },
    { significand: 1n, exponent: 0 },
  );
  // Keep overflow visible to area callers and retain the direction of tiny turns.
  const area = Math.max(Number.MIN_VALUE, magnitude);
  return exact < 0n ? -area : area;
}
