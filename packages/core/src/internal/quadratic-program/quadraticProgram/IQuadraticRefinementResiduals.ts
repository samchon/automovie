/** Original-unit KKT residuals of one primal and signed-dual pair. */
export interface IQuadraticRefinementResiduals {
  /** Largest endpoint violation over all original rows, in row units. */
  maximumViolation: number;

  /** Infinity norm of `H·x + q + Aᵀ·y`, with every original row in `A`. */
  stationarityResidual: number;

  /** Largest row complementarity, as the endpoint convention measures it. */
  complementarityResidual: number;
}
