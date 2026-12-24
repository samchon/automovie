import type { IAutoMovieQuadraticRow } from "./IAutoMovieQuadraticRow";

/**
 * Data and callback contracts shared by the SolveBoundedDisplacement
 * operations.
 */
export namespace IAutoMovieSolveBoundedDisplacement {
  /**
   * Minimum squared nonnegative travel under box caps and every supplied affine
   * condition.
   *
   * `solveBoundedDisplacement` admits the full quadratic problem before
   * selecting constraints. It adds each group's worst unsatisfied row in
   * deterministic input order and checks every original row after each solve.
   * When the rows cannot all be met, the best travel stands beside an error.
   * Geometry, mass interpretation and numerical scaling belong to the caller.
   */
  export interface IInput {
    /**
     * Strictly positive finite objective weights, one per travel coordinate;
     * these are caller-supplied weights, not necessarily kilograms.
     */
    mass: readonly number[];
    /**
     * Finite nonnegative travel cap for each coordinate, in that coordinate's
     * caller-chosen displacement unit; length equals mass.length.
     */
    upper: readonly number[];
    /**
     * All affine contact conditions, borrowed without mutation; an empty set
     * returns the exact zero travel optimum after admission.
     */
    constraints: readonly IInputConstraint[];
    /**
     * Finite positive absolute maximum row-bound violation accepted on the
     * returned vector, in the supplied rows' numerical units.
     *
     * @exclusiveMinimum 0
     */
    tolerance: number;
    /**
     * Positive safe-integer limit on restricted solves; a problem that is
     * unresolved at that count gives its best travel beside an error.
     *
     * @exclusiveMinimum 0
     */
    maximumRounds: number;
  }
  /**
   * Displacement and the measurement of every row on it.
   *
   * The returned travel has been clipped to each exact [0, upper] box and then
   * checked against every original row. Uninvolved coordinates retain the exact
   * zero optimum. Beside an error it is the travel with the smallest violation
   * of all rounds.
   */
  export interface IResult {
    /**
     * Caller-owned displacement vector in original coordinate order, with 0 <=
     * travel[i] <= upper[i], and with every row within tolerance unless an error
     * stands beside it.
     */
    travel: number[];
    /**
     * Maximum nonnegative bound violation over every original affine row on the
     * exact returned travel, in row-value units.
     *
     * @minimum 0
     */
    violation: number;
    /**
     * Number of restricted numerical solves completed; zero when the all-zero
     * unconstrained optimum already satisfies every row.
     */
    rounds: number;
    /**
     * Status of the last quadratic solve behind this travel, 1 after numerical
     * work, or null when it is the zero start.
     */
    status: number | null;
  }

  /** One element of `constraints` of `IInput`. */
  export interface IInputConstraint {
    /**
     * Original affine interval row over travel coordinates; all coefficients
     * and bounds pass the shared quadratic admission.
     */
    row: IAutoMovieQuadraticRow;
    /**
     * Map identity used to add one worst unsatisfied row per group each round;
     * no integer or geometry meaning is inferred from this number.
     */
    group: number;
  }
}
