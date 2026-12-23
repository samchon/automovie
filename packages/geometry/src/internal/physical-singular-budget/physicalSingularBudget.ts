import type { IAutoMovieSingularMatrixBudget } from "@automovie/interface";

/**
 * The SVD work budget of one physical target solve, sized by its own design.
 *
 * One-sided Jacobi sweeps converge quadratically once the columns are nearly
 * orthogonal, so the sweep count only guards against a solve that never ends.
 *
 * @param rows Residual rows of the design.
 * @param columns Free coordinates of the design.
 */
export function physicalSingularBudget(
  rows: number,
  columns: number,
): IAutoMovieSingularMatrixBudget {
  return {
    maxEntries: Math.max(rows, columns) * columns,
    maxSweeps: 64,
    orthogonalityTolerance: 1e-10,
  };
}
