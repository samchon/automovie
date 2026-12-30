import { resolveProbeBalance } from "./resolveProbeBalance";

/**
 * Compare rear and front solid angles. A tie keeps the probe.
 *
 * The exact area is positive, so aligned votes need no floating comparison.
 * For opposing votes, bound the error of the areas as well as their sum.
 */
export function admitsProbe(
  size: number,
  balance: Int8Array,
  areas: Float64Array,
): boolean {
  const half: number = Math.ceil(size / 2);
  let front: boolean = false;
  let back: boolean = false;
  for (let j: number = 0; j < half; ++j)
    for (let i: number = 0; i <= j; ++i) {
      const index: number = j * half + i;
      // Including the transpose at most doubles the 24 votes in a slot.
      const difference: number =
        balance[index]! + (i === j ? 0 : balance[i * half + j]!);
      balance[index] = difference;
      if (difference < 0) front = true;
      if (difference > 0) back = true;
    }
  if (!front || !back) return !back;

  let sum: number = 0;
  let votes: number = 0;
  let terms: number = 0;
  for (let j: number = 0; j < half; ++j)
    for (let i: number = 0; i <= j; ++i) {
      const difference: number = balance[j * half + i]!;
      if (difference === 0) continue;
      sum += difference * areas[j * (half + 1) + i]!;
      votes += Math.abs(difference);
      ++terms;
    }

  // Coordinates have magnitude <= 1. The atan2 numerator and denominator
  // each err by < 6 eps, its gradient norm is <= 1 for denominator >= 1,
  // and atan2Binary64 contributes < 2 ulps. Allow 16 eps per corner and
  // 32 more for three sums. Each area is <= 2π/3. With terms <= 2^49
  // the product and accumulation error is below 4 eps per term per vote.
  const error: number = (96 + 4 * terms) * Number.EPSILON * votes;
  if (Math.abs(sum) > error) return sum < 0;
  return resolveProbeBalance(size, balance);
}
