/**
 * Penalty sequential convex optimisation with a box trust region: sco's
 * `BasicTrustRegionSQP` (github.com/tesseract-robotics/trajopt
 * `trajopt_sco/src/optimizers.cpp` at commit
 * 23335de0a6828163cebdd165dd440403a96d2dd7, BSD-2-Clause and Apache-2.0), the
 * outer loop of TrajOpt (Schulman et al. 2014, "Motion planning with sequential
 * convex optimization and convex collision checking", IJRR 33:1251).
 *
 * The caller convexifies its problem about an iterate at one merit coefficient
 * per constraint and solves the convex model inside a box about the iterate;
 * the loop takes or rejects each step by the ratio of the merit's exact to its
 * modelled improvement, shrinks or grows the box, and raises the coefficients
 * of the constraints still violated past the tolerance. The merit is the costs
 * plus each constraint's violation times its coefficient, the l1 exact penalty
 * (Nocedal and Wright 2006, "Numerical Optimization", 2nd ed., section 17.2).
 */
export namespace IAutoMovieMotionHumanSequentialConvex {
  /**
   * An iterate's exact reading: sco's `results_.cost_vals` and
   * `results_.cnt_viols`, as the loop reads them.
   */
  export interface IEvaluation {
    /** The costs summed (`vecSum(cost_vals)`), in the merit's units. */
    objective: number;

    /**
     * Each constraint's violation (`cnt_viols`), in the order and units its
     * coefficient weighs. A constraint of several values violates by their
     * violations' sum (`Constraint::violation`).
     */
    violations: readonly number[];
  }

  /**
   * The convex model's solution inside a box: sco's trust-region trial
   * (`setTrustBoxConstraints` then `model_->optimize()`).
   */
  export interface IStep<X> {
    /**
     * The iterate the solution reaches (`new_x`, the problem's variables among
     * the model's), inside the caller's hard set.
     */
    trial: X;

    /**
     * The model's merit at the solution (`model_merit`: the convexified costs
     * plus each linearised constraint's violation times its coefficient), in
     * the same absolute units as `IEvaluation`.
     */
    merit: number;

    /**
     * Whether the convex solver could not solve the model (`status !=
     * CVX_SOLVED`); the loop then tries a smaller box. A solution otherwise.
     */
    failed: boolean;
  }

  /**
   * The convex model about an iterate at the merit coefficients: the
   * convexified costs and the constraints as penalties (`cntsToCosts`).
   */
  export interface IModel<X> {
    /**
     * Solve the model inside a box about its iterate.
     *
     * @param box The box's half-width in every variable (`trust_box_size`), in
     *   the variables' units, intersected with their hard bounds.
     * @returns The solution.
     */
    solve(box: number): IAutoMovieMotionHumanSequentialConvex.IStep<X>;
  }

  /** The problem, as the caller reads it. */
  export interface IProblem<
    X,
    E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  > {
    /**
     * The start inside the hard set nearest an iterate
     * (`OptProb::getClosestFeasiblePoint`).
     *
     * @param x The iterate.
     * @returns The nearest start inside the variables' hard bounds.
     */
    closest(x: X): X;

    /**
     * An iterate's exact reading.
     *
     * @param x The iterate.
     * @returns Its costs and violations, and whatever else the caller reads.
     */
    evaluate(x: X): E;

    /**
     * The convex model about an iterate (`convexifyCosts`,
     * `convexifyConstraints`, `cntsToCosts`).
     *
     * @param x The iterate.
     * @param evaluation Its exact reading.
     * @param coefficients The merit coefficient each constraint is priced at
     *   (`merit_error_coeffs`), in the order of `IEvaluation.violations`.
     * @returns The model.
     */
    convexify(
      x: X,
      evaluation: E,
      coefficients: readonly number[],
    ): IAutoMovieMotionHumanSequentialConvex.IModel<X>;
  }

  /**
   * The loop's parameters, sco's `BasicTrustRegionSQPParameters`, each in the
   * problem's own units.
   */
  export interface IParameters {
    /** The least ratio of exact to modelled improvement a step is taken at. */
    improveRatioThreshold: number;

    /** The box below which the solve has converged. */
    minTrustBoxSize: number;

    /** The modelled improvement below which the solve has converged. */
    minApproxImprove: number;

    /**
     * The modelled improvement, as a share of the merit's magnitude, below
     * which the solve has converged.
     */
    minApproxImproveFrac: number;

    /** The SQP iterations at one set of merit coefficients at most. */
    maxIter: number;

    /** The box's factor on a step not taken. */
    trustShrinkRatio: number;

    /** The box's factor on a step taken. */
    trustExpandRatio: number;

    /** The violation below which a constraint is met. */
    cntTolerance: number;

    /** The sets of merit coefficients solved at at most. */
    maxMeritCoeffIncreases: number;

    /**
     * The failed convex models one iterate is given smaller boxes for. The last
     * of them is tried in the least box.
     */
    maxQpSolverFailures: number;

    /** The factor each raise multiplies a merit coefficient by. */
    meritCoeffIncreaseRatio: number;

    /** The merit coefficient each constraint starts at. */
    meritErrorCoeff: number;

    /**
     * Whether a raise grows the violated constraints' coefficients only; every
     * coefficient otherwise.
     */
    inflateConstraintsIndividually: boolean;

    /** The box the solve starts with. */
    trustBoxSize: number;
  }

  /**
   * How a solve ended, sco's `OptStatus`: `converged` (`OPT_CONVERGED`),
   * `scoIterationLimit` (`OPT_SCO_ITERATION_LIMIT`, still violated after
   * `maxIter` iterations at one set of coefficients), `penaltyIterationLimit`
   * (`OPT_PENALTY_ITERATION_LIMIT`, still violated after every set) or `failed`
   * (`OPT_FAILED`, the convex solver could not solve a model in any box).
   */
  export type Status =
    | "converged"
    | "scoIterationLimit"
    | "penaltyIterationLimit"
    | "failed";

  /** A solve's result. */
  export interface IResult<X, E> {
    /** The last iterate taken (`results_.x`). */
    x: X;

    /** Its exact reading. */
    evaluation: E;

    /** How the solve ended (`results_.status`). */
    status: IAutoMovieMotionHumanSequentialConvex.Status;

    /** The merit coefficient each constraint ended at. */
    coefficients: readonly number[];
  }
}
