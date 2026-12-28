import { logBinary64 } from "../../binary64/binary64Operations/logBinary64";
import { ELLPE_P } from "../../special-functions/ellipticIntegrals/ELLPE_P";
import { ELLPE_Q } from "../../special-functions/ellipticIntegrals/ELLPE_Q";
import { ELLPK_C1 } from "../../special-functions/ellipticIntegrals/ELLPK_C1";
import { ELLPK_P } from "../../special-functions/ellipticIntegrals/ELLPK_P";
import { ELLPK_Q } from "../../special-functions/ellipticIntegrals/ELLPK_Q";
import { MACHEP } from "../../special-functions/ellipticIntegrals/MACHEP";
import { polevl } from "../../special-functions/ellipticIntegrals/polevl";

/**
 * Evaluate `d / L = 2 E(m) / K(m) - 1` and its exact derivative `d(d/L)/dm`
 * for `m` in `(0, 1)`, sharing one `logBinary64(1 - m)` call across `K` and `E`.
 *
 * From `K'(m) = (E - (1 - m) K) / (2 m (1 - m))` and `E'(m) = (E - K) / (2 m)`:
 * `d(2 E / K - 1)/dm = (2 (1 - m) E K - (1 - m) K^2 - E^2) / (m (1 - m) K^2)`
 * `= -1 - ((E - (1 - m) K) / K)^2 / (m (1 - m))`, manifestly `<= -1` without
 * cancellation near `m = 0`.
 */
export function pinnedElasticaChordAndSlope(
  m: number,
): { readonly chord: number; readonly slope: number } {
  const m1: number = 1 - m;
  const logM1: number = logBinary64(m1);
  const e: number = polevl(m1, ELLPE_P) - logM1 * (m1 * polevl(m1, ELLPE_Q));
  const k: number =
    m1 > MACHEP
      ? polevl(m1, ELLPK_P) - logM1 * polevl(m1, ELLPK_Q)
      : ELLPK_C1 - 0.5 * logM1;
  const diff: number = (e - m1 * k) / k;
  return {
    chord: (2 * e) / k - 1,
    slope: -1 - (diff * diff) / (m * m1),
  };
}
