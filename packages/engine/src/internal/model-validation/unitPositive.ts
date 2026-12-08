import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Require coefficients in(0,1] as resolveImpact admits.
 *
 * The trait gate aligns its hardness/penetrability domain with the response
 * owner.
 *
 * Zero is excluded by the response contract, not a fixture adjustment.
 *
 * Open lower and inclusive upper endpoints are explicit.
 *
 * Fixed scalar comparisons cost constant work.
 *
 * Both impact coefficients reuse the same admission rule.
 *
 * Only diagnostics remain; no impact simulation or native body is acquired.
 */
export function unitPositive(
  value: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (value <= 0 || value > 1)
    collector.push("range", path, `${label} must be within (0, 1]`, value);
}
