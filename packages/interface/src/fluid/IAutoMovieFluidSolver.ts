/**
 * Fixed-step integration settings and the budgets validation enforces.
 *
 * validateFluidDomain checks finite authored scalars and rejects a computed
 * Courant number above one at referenceDepth. Initial depths are bounded by
 * referenceDepth. Inflow can raise solved depths beyond it during replay.
 */
export interface IAutoMovieFluidSolver {
  /**
   * Integration step in seconds; strictly positive.
   *
   * @exclusiveMinimum 0
   */
  fixedStepDuration: number;

  /**
   * Gravity magnitude in m/s²; strictly positive (standard gravity is
   * `9.80665`).
   *
   * @exclusiveMinimum 0
   */
  gravity: number;

  /**
   * Linear drag in inverse seconds, nonnegative, dividing updated face velocity
   * by 1 + dt * drag. Zero disables this drag term.
   *
   * @minimum 0
   */
  drag: number;

  /**
   * Nonnegative depth threshold in metres; a cell is wet only above it. A face
   * beside dry ground remains still unless the wet free surface stands above
   * that ground. Zero still prevents flow from empty cells, while positive
   * thresholds suppress thinner wet films.
   *
   * @minimum 0
   */
  dryDepth: number;

  /**
   * Strictly positive design depth in metres, used for the Courant comparison
   * and as the upper bound on initial depth. Solved inflow is not capped to
   * it.
   *
   * @exclusiveMinimum 0
   */
  referenceDepth: number;

  /**
   * Highest absolute step index, a positive safe integer bounding one replay's
   * iteration count. Seeking beyond it throws.
   *
   * @minimum 1
   * @type int64
   * @todo validateFluidDomain refuses more than 100,000 steps. Once it compares
   *   the measured budget with the one the production states, only that budget
   *   limits the replay.
   */
  maxSteps: number;
}
