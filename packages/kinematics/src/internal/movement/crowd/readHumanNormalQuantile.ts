import { HUMAN_NORMAL_QUANTILE_CENTRAL_DENOMINATOR as B } from "./HUMAN_NORMAL_QUANTILE_CENTRAL_DENOMINATOR";
import { HUMAN_NORMAL_QUANTILE_CENTRAL_NUMERATOR as A } from "./HUMAN_NORMAL_QUANTILE_CENTRAL_NUMERATOR";
import { HUMAN_NORMAL_QUANTILE_LOW as LOW } from "./HUMAN_NORMAL_QUANTILE_LOW";
import { readHumanNormalQuantileTail } from "./readHumanNormalQuantileTail";

/**
 * The standard normal's quantile function, by Acklam's rational approximation
 * (relative error below 1.15e-9).
 *
 * @param p A probability in (0, 1).
 * @returns The value the standard normal lies below with probability `p`.
 */
export function readHumanNormalQuantile(p: number): number {
  if (p < LOW) return readHumanNormalQuantileTail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - LOW)
    return -readHumanNormalQuantileTail(Math.sqrt(-2 * Math.log(1 - p)));
  const q: number = p - 0.5;
  const r: number = q * q;
  return (
    ((((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) *
      q) /
    (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1)
  );
}
