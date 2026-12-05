import type { IAutoMovieSingularMatrixBudget } from "@automovie/interface";

/** Physical singular-matrix budget policy. */
export namespace AutoMovieEnginePhysicalSingularBudget {
  /**
   * The SVD work budget every physical target solve shares.
   *
   * A design has at most 1024 residual rows and 64 coordinates, so 65536
   * entries bound it exactly.
   */
  export const DEFAULTS: IAutoMovieSingularMatrixBudget = {
    maxEntries: 65536,
    maxSweeps: 64,
    orthogonalityTolerance: 1e-10,
  };
}
