import { logBinary64 } from "../../binary64/binary64Operations/logBinary64";
import { ELLPK_C1 } from "./ELLPK_C1";
import { ELLPK_P } from "./ELLPK_P";
import { ELLPK_Q } from "./ELLPK_Q";
import { MACHEP } from "./MACHEP";
import { polevl } from "./polevl";

/**
 * Compute the complete elliptic integral of the first kind from `m1 = 1 - m`.
 *
 * Port of Cephes `ellpk`. Throws for a negative `m1`.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the integral of its Cephes
 * sources
 */
export function firstKind(m1: number): number {
  if (m1 < 0) throw new Error(`ellpk: m1 ${m1} is negative`);
  // The reciprocal-modulus limit grows logarithmically above a square-root denominator.
  if (m1 === Infinity) return 0;
  if (m1 > 1) {
    return firstKind(1 / m1) / Math.sqrt(m1);
  }
  if (m1 > MACHEP)
    return polevl(m1, ELLPK_P) - logBinary64(m1) * polevl(m1, ELLPK_Q);
  if (m1 === 0) return Infinity;
  return ELLPK_C1 - 0.5 * logBinary64(m1);
}
