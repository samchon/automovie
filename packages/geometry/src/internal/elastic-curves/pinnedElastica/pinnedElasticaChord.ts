import { logBinary64 } from "../../binary64/binary64Operations/logBinary64";
import { ELLPE_P } from "../../special-functions/ellipticIntegrals/ELLPE_P";
import { ELLPE_Q } from "../../special-functions/ellipticIntegrals/ELLPE_Q";
import { ELLPK_C1 } from "../../special-functions/ellipticIntegrals/ELLPK_C1";
import { ELLPK_P } from "../../special-functions/ellipticIntegrals/ELLPK_P";
import { ELLPK_Q } from "../../special-functions/ellipticIntegrals/ELLPK_Q";
import { MACHEP } from "../../special-functions/ellipticIntegrals/MACHEP";
import { firstKind } from "../../special-functions/ellipticIntegrals/firstKind";
import { polevl } from "../../special-functions/ellipticIntegrals/polevl";
import { secondKind } from "../../special-functions/ellipticIntegrals/secondKind";

/*
 * The buckled shape of a slender rod pinned at both ends and pressed along its
 * chord, the Euler elastica in its first mode, in closed form (Timoshenko and
 * Gere 1961, Theory of Elastic Stability, §2.7, "Large deflections of buckled
 * bars"; Love 1927, A Treatise on the Mathematical Theory of Elasticity,
 * §263).
 *
 * The rod's tangent leaves each end at the slope `θ0` from its chord, and every
 * shape is fixed by the parameter `m = k^2`, `k = sin(θ0 / 2)`, with `K` and
 * `E` the complete elliptic integrals of the first and second kinds at `m`
 * (`AutoMovieGeometryEllipticFunctions`):
 *
 * - The chord's share of the arc: `d / L = 2 E(m) / K(m) - 1`.
 * - Its derivative: `d(d/L)/dm = -1 - ((E - (1 - m) K) / K)^2 / (m (1 - m))`.
 * - The tangent's angle from the chord at arc `s` from one end, toward the bow:
 *   `θ(s) = 2 arcsin(k sn(K (1 - 2 s / L) | m))`, `θ0` at that end, zero at the
 *   middle and `-θ0` at the other end.
 * - The greatest curvature, at the middle: `κ = 4 k K / L`.
 */

/**
 * The chord's share of the arc at a parameter.
 * Parameter m: The parameter, 0 for the straight rod, below 1.
 * Returns: `d / L`.
 */
export function pinnedElasticaChord(m: number): number {
  const m1: number = 1 - m;
  if (m1 > 0 && m1 <= 1) {
    const logM1: number = m1 === 1 ? 0 : logBinary64(m1);
    const e: number = polevl(m1, ELLPE_P) - logM1 * (m1 * polevl(m1, ELLPE_Q));
    const k: number =
      m1 > MACHEP
        ? polevl(m1, ELLPK_P) - logM1 * polevl(m1, ELLPK_Q)
        : ELLPK_C1 - 0.5 * logM1;
    return (2 * e) / k - 1;
  }
  return (2 * secondKind(m)) / firstKind(m1) - 1;
}
