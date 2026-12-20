import { HUMAN_NORMAL_QUANTILE_TAIL_DENOMINATOR as D } from "./HUMAN_NORMAL_QUANTILE_TAIL_DENOMINATOR";
import { HUMAN_NORMAL_QUANTILE_TAIL_NUMERATOR as C } from "./HUMAN_NORMAL_QUANTILE_TAIL_NUMERATOR";

/**
 * The standard normal quantile's tail form, of `q = sqrt(-2 ln p)` for the
 * tail's probability `p`.
 *
 * @param q The tail's transformed probability.
 * @returns The quantile's magnitude, negative for the lower tail's `p`.
 */
export function readHumanNormalQuantileTail(q: number): number {
  return (
    (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) /
    ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1)
  );
}
