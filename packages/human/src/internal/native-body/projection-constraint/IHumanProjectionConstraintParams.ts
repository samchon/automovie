/**
 * Injectable numerical bracketing parameters for solving a monotone scalar
 * projection constraint on a finite candidate domain `[base * minRatio, base * maxRatio]`.
 *
 * Mathematical basis (`ESTIMATE` numerical solver controls):
 * - Uniformly samples `probeCount >= 2` candidate projections across
 *   `[base * minRatio, base * maxRatio]`, verifies monotone non-decreasing
 *   response within tolerance, rejects non-identifiable multi-hit responses,
 *   and refines any unique sign-change bracket via Illinois/secant-bisection
 *   root finding.
 */
export interface IHumanProjectionConstraintParams {
  /**
   * Lower search bound as a positive multiple of `base` (`0 < minRatio < maxRatio`).
   *
   * @exclusiveMinimum 0
   */
  readonly minRatio: number;
  /**
   * Upper search bound as a positive multiple of `base` (`maxRatio > minRatio`).
   *
   * @exclusiveMinimum 0
   */
  readonly maxRatio: number;
  /** Number of uniform bracket probes across the candidate domain (`>= 2`). */
  readonly probeCount: number;
  /** Root-finder stopping tolerance in physical mm (`> 0`). */
  readonly rootTolerance: number;
  /** Maximum bracketed-root iterations (`>= 1`). */
  readonly maxIterations: number;
}
