import type { ISeparationGap } from "./ISeparationGap";

/** Order two exact separations even when both bounds and the nearest values coincide. */
export function compareSeparationGaps(first: ISeparationGap, second: ISeparationGap): -1 | 0 | 1 {
  const scale: number = Math.min(first.scale, second.scale);
  const u: bigint = second.denominator << BigInt(first.scale - scale);
  const v: bigint = first.denominator << BigInt(second.scale - scale);
  const x: bigint = first.squared * u * u;
  const y: bigint = second.squared * v * v;
  const difference: bigint = first.radius * u - second.radius * v;
  // Opposite signs give a sum of roots. For two negative roots,
  // exchanging their order restores the usual difference.
  const order: bigint = first.interior
    ? second.interior ? differenceOfRoots(y, x) : -sumOfRoots(-difference)
    : second.interior ? sumOfRoots(difference) : differenceOfRoots(x, y);
  return order < 0n ? -1 : order > 0n ? 1 : 0;

  function differenceOfRoots(left: bigint, right: bigint): bigint {
    return difference < 0n ? -compare(right, left, -difference) : compare(left, right, difference);
  }

  function sumOfRoots(amount: bigint): bigint {
    if (amount < 0n) return 1n;
    const rest: bigint = amount * amount - x - y;
    return rest < 0n ? 1n : 4n * x * y - rest * rest;
  }

  // Compare sqrt(left) with sqrt(right) + amount, both nonnegative.
  // Check the sign again before squaring away the remaining radical.
  function compare(left: bigint, right: bigint, amount: bigint): bigint {
    if (amount === 0n) return left - right;
    const square: bigint = amount * amount;
    const rest: bigint = left - right - square;
    return rest < 0n ? rest : rest * rest - 4n * square * right;
  }
}
