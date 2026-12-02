import { AutoMovieEngineEllipticFunctions } from "../AutoMovieEngineEllipticFunctions";
import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/*
 * Pinned-elastica numerical operations and supported parameter bounds.
 */
export namespace AutoMovieEngineMathPinnedElastica {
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

  /*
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

  /*
   * Prepare the parameter of the shape whose chord is a share of its arc, by a
   * bracketed root (`bracketedRoot`) of `pinnedElasticaChord(m) - ratio` over `[0, PINNED_ELASTICA_HIGHEST]`:
   * the share falls monotonically from 1 as `m` grows.
   * Returns: A reader of `m` for the chord's share of the arc, `d / L`; 0 for a
   * share of 1 or more, the straight rod. It throws for a share no shape up to
   * `PINNED_ELASTICA_HIGHEST` shortens to.
   */
  export function preparePinnedElasticaParameter(): (ratio: number) => number {
    const low: number = pinnedElasticaChord(PINNED_ELASTICA_HIGHEST);
    return (ratio: number): number => {
      if (ratio >= 1) return 0;
      if (ratio <= low)
        throw new Error(
          `an elastica's chord shortens to ${low} of its arc at most, not ${ratio}`,
        );
      return AutoMovieEngineMath.bracketedRoot(
        (m: number): number => pinnedElasticaChord(m) - ratio,
        0,
        PINNED_ELASTICA_HIGHEST,
        PINNED_ELASTICA_TOLERANCE,
      );
    };
  }

  /*
   * Prepare the tangent's angle from the chord along the arc.
   * Parameter m: The parameter.
   * Returns: A reader of `θ`, radians, toward the bow, at the ratio of the arc
   * from the first end over the whole, 0 to 1.
   */
  export function preparePinnedElasticaSlope(
    m: number,
  ): (ratio: number) => number {
    if (m === 0) return (): number => 0;
    const K: number = AutoMovieEngineEllipticFunctions.firstKind(1 - m);
    const k: number = Math.sqrt(m);
    const jacobi: (u: number) => AutoMovieEngineEllipticFunctions.IJacobi =
      AutoMovieEngineEllipticFunctions.prepareJacobi(m);
    return (ratio: number): number =>
      2 * Math.asin(k * jacobi(K * (1 - 2 * ratio)).sn);
  }

  /*
   * The greatest curvature, at the middle.
   * Parameter m: The parameter.
   * Parameter length: The arc, metres.
   * Returns: `κ`, per metre.
   */
  export function pinnedElasticaCurvature(m: number, length: number): number {
    return (
      (4 * Math.sqrt(m) * AutoMovieEngineEllipticFunctions.firstKind(1 - m)) /
      length
    );
  }

  /*
   * The greatest parameter a share is sought below: `1 - 2^-40`, where the
   * chord has passed through the rod's ends and back (`d / L` about -0.93).
   */
  export const PINNED_ELASTICA_HIGHEST: number = 1 - 2 ** -40;

  /*
   * The parameter's tolerance in the bracketed root.
   */
  export const PINNED_ELASTICA_TOLERANCE: number = 1e-12;
}
