import { AutoMovieEngineEllipticFunctions } from "../../../math/AutoMovieEngineEllipticFunctions";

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
 * (`AutoMovieEngineEllipticFunctions`):
 *
 * - The chord's share of the arc: `d / L = 2 E(m) / K(m) - 1`.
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
  return (
    (2 * AutoMovieEngineEllipticFunctions.secondKind(m)) /
      AutoMovieEngineEllipticFunctions.firstKind(1 - m) -
    1
  );
}
