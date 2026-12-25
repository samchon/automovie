import type { IQuadraticProgress } from "./IQuadraticProgress";

/**
 * Convergence threshold of an interior reading.
 *
 * Full and reduced thresholds keep feasible optima apart from certificates. They are the
 * defaults of Clarabel, except for the full gap and feasibility, which ask for ten times
 * as much: 1e-9 of the scaled problem and not 1e-8.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the terms of
 * convergence
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
 *
 * @param reading The scalar diagnostics of an iterate.
 * @param reduced Whether the reduced-accuracy thresholds apply.
 * @returns 1 or 4 when solved, 2 or 5 for a primal infeasibility certificate,
 * 3 or 6 for a dual one, the latter of each at reduced accuracy, else 0.
 */
export function readQuadraticInteriorConvergence(
  reading: IQuadraticProgress,
  reduced: boolean,
): number {
  const gap: number = reduced ? 5e-5 : 1e-9;
  const feas: number = reduced ? 1e-4 : 1e-9;
  if (
    reading.ratio <= 1 &&
    (reading.gap < gap || reading.relativeGap < gap) &&
    reading.primalResidual < feas &&
    reading.dualResidual < feas
  )
    return reduced ? 4 : 1;
  if (reading.ratio > (reduced ? 1e7 : 1e9)) {
    const absolute: number = reduced ? 5e-12 : 1e-8;
    const relative: number = reduced ? 5e-5 : 1e-8;
    if (
      reading.bz < -absolute &&
      reading.primalInfeasibility < -relative * reading.bz
    )
      return reduced ? 5 : 2;
    if (
      reading.qx < -absolute &&
      reading.dualInfeasibility < -relative * reading.qx
    )
      return reduced ? 6 : 3;
  }
  return 0;
}
