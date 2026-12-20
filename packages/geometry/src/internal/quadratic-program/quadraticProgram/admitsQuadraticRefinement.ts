import type { IQuadraticRefinementResiduals } from "./IQuadraticRefinementResiduals";

/**
 * Tell whether every original KKT residual passes a tolerance.
 *
 * @param reading The measured residuals.
 * @param tolerance The caller's acceptance tolerance.
 * @returns Whether violation, stationarity and complementarity are all within
 * the tolerance.
 */
export function admitsQuadraticRefinement(
  reading: IQuadraticRefinementResiduals,
  tolerance: number,
): boolean {
  return (
    reading.maximumViolation <= tolerance &&
    reading.stationarityResidual <= tolerance &&
    reading.complementarityResidual <= tolerance
  );
}
