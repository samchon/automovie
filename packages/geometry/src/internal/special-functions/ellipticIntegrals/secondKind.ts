import { logBinary64 } from "../../binary64/binary64Operations/logBinary64";
import { ELLPE_P } from "./ELLPE_P";
import { ELLPE_Q } from "./ELLPE_Q";
import { polevl } from "./polevl";

/**
 * Compute the complete elliptic integral of the second kind.
 *
 * Port of Cephes `ellpe`. Throws for `m` above 1.
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the integral of its Cephes
 * sources
 */
export function secondKind(m: number): number {
  const x: number = 1 - m;
  if (x <= 0) {
    if (x === 0) return 1;
    throw new Error(`ellpe: m ${m} exceeds 1`);
  }
  if (x > 1) return secondKind(1 - 1 / x) * Math.sqrt(x);
  return polevl(x, ELLPE_P) - logBinary64(x) * (x * polevl(x, ELLPE_Q));
}
