import type { IAutoMovieSingularMatrixBudget } from "@automovie/interface";

/**
 * The SVD work budget every physical target solve shares: a design has at
 * most 1024 residual rows and 64 coordinates, so 65536 entries bound it.
 */
export const PHYSICAL_SINGULAR_BUDGET: IAutoMovieSingularMatrixBudget = {
  maxEntries: 65536,
  maxSweeps: 64,
  orthogonalityTolerance: 1e-10,
};
