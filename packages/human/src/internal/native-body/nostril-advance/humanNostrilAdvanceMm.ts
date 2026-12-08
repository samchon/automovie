import type { IHumanNostrilAdvanceParams } from "./IHumanNostrilAdvanceParams";

/**
 * Compute anterior translation of a nostril cutter under nasal depth and
 * breadth caliper scale ratios.
 *
 * Mathematical and anatomical basis:
 * - Decomposes caliper scale ratios `(depthRatio, breadthRatio)` around the
 *   unit baseline `(1, 1)` into two non-negative piecewise-linear modes:
 *   coupled nasal expansion `max(0, min(depthRatio, breadthRatio) - 1)` when
 *   projection and alar breadth grow together, and leptorrhine depth-over-breadth
 *   excess `max(0, depthRatio - breadthRatio)` when nasal projection outpaces
 *   alar breadth (or the alae narrow).
 * - The resulting translation is continuous on `(0, Infinity)^2`, zero at
 *   `(1, 1)` and across the non-advancing cone `depthRatio <= min(1, breadthRatio)`,
 *   non-negative everywhere (never pulling the cutter backward into the
 *   posterior nose-port band), and monotonically non-decreasing in `depthRatio`.
 *
 * Provisional limitation: this two-coefficient surrogate is an immature
 * empirical approximation (`ESTIMATE`) calibrated on single-specimen caliper
 * sweeps. Future revisions should solve the nostril bore position directly
 * from the realized alar-rim and columella-floor loft envelope.
 */
export function humanNostrilAdvanceMm(
  depthRatio: number,
  breadthRatio: number,
  params: IHumanNostrilAdvanceParams,
): number {
  if (!(depthRatio > 0 && breadthRatio > 0))
    throw new Error("nostril advance requires positive nasal caliper ratios");
  if (params.coupledMm < 0 || params.excessMm < 0)
    throw new Error("nostril advance coefficients must be non-negative");
  const coupled: number = Math.max(0, Math.min(depthRatio, breadthRatio) - 1);
  const excess: number = Math.max(0, depthRatio - breadthRatio);
  return params.coupledMm * coupled + params.excessMm * excess;
}
