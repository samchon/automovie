/** What one descent reads. */
export namespace IAutoMovieFitDigitDescent {
  /** Typed termination reason reported by a projected LM descent. */
  export type Termination =
    | "admitted"
    | "tolerance"
    | "gradient"
    | "parameter"
    | "function"
    | "minRadius"
    | "emptyFreeSet"
    | "maxIterations"
    | "singular"
    | "nonfinite";

  /** Per-solve iteration, evaluation and convergence telemetry. */
  export interface IMetrics {
    readonly iterations: number;
    readonly acceptedSteps: number;
    readonly rejectedSteps: number;
    readonly residualEvaluations: number;
    readonly jacobianAssemblies: number;
    readonly finalGainRatio: number | null;
    readonly finalRadius: number;
    readonly primaryNorm: number;
    readonly secondaryNorm: number;
    readonly maxInequalityViolation: number;
    readonly maxProjectedGradient: number;
  }

  /** What one descent reads. */
  export interface IProps {
    /** The start, the variables' values. */
    start: readonly number[];

    /**
     * Both residuals at `x`, metres.
     *
     * Synchronously return finite metre residual vectors of fixed lengths for
     * borrowed coordinate values: a nonempty primary, optional signed
     * inequalities (`c_k(x) <= 0` admissible, `c_k(x) > 0` violated), and a
     * secondary that an empty vector disables. Leave coordinates unchanged and
     * propagate failures. Reads include finite-difference probes for columns
     * without a derivative.
     */
    read: (x: readonly number[]) => IReading;

    /**
     * The variables projected into their range.
     *
     * Return a fresh finite coordinate vector with the same length and units as
     * start, projected into its admissible ranges. Leave borrowed inputs
     * unchanged; the initial point, derivative probes and accepted trials all
     * rely on this projection. Exceptions propagate and no callback is
     * retained.
     */
    project: (x: readonly number[]) => number[];

    /**
     * Equivalent single-axis projection for independent bounds. Omit when
     * the projected coordinate also depends on other variables. The solver
     * still applies project to the complete starting pose and each trial.
     */
    projectCoordinate?: (index: number, value: number) => number;

    /**
     * Optional explicit absolute finite-difference half-width. When omitted,
     * numeric differentiation uses `relativeStepSize * max(1, |x_i|)`
     * independently of the stopping tolerances.
     *
     * @exclusiveMinimum 0
     */
    step?: number;

    /**
     * Relative finite-difference step size (Ceres `70d6efc7c7`,
     * `include/ceres/numeric_diff_options.h:46`, default `1e-6`), separate
     * from stopping tolerances.
     *
     * @exclusiveMinimum 0
     */
    relativeStepSize?: number;

    /**
     * Stop a primary-only feasibility search as soon as its residual norm
     * meets tolerance and all inequalities are satisfied. Omit for a closest
     * fit to Ceres tolerances.
     */
    stopAtTolerance?: boolean;

    /**
     * Optional caller admission predicate for a primary-only search, tested on
     * the opening and each accepted reading before differentiating it. Return
     * true to stop immediately at that accepted iterate.
     */
    admitted?: (x: readonly number[], reading: IReading) => boolean;

    /**
     * Optional cap on outer Levenberg-Marquardt iterations. Omit for an
     * unbounded descent to convergence or admission.
     *
     * @minimum 0
     */
    maxIterations?: number;

    /**
     * Relative step-size convergence tolerance (Ceres `70d6efc7c7`,
     * `include/ceres/solver.h:319`, default `1e-8`): stop when
     * `||dx||_2 <= parameterTolerance * (||x||_2 + parameterTolerance)`.
     *
     * @minimum 0
     */
    parameterTolerance?: number;

    /**
     * Ceres `function_tolerance` relative cost-change stop (Ceres `70d6efc7c7`,
     * `include/ceres/solver.h:308`, default `1e-6`): stop when an accepted
     * step reduces cost by at most `functionTolerance * currentCost`.
     *
     * @minimum 0
     */
    functionTolerance?: number;

    /**
     * Projected gradient infinity-norm tolerance (Ceres `70d6efc7c7`,
     * `include/ceres/solver.h:314`, default `1e-10`).
     *
     * @minimum 0
     */
    gradientTolerance?: number;

    /**
     * Minimum trust-region gain ratio `rho` required to accept a trial step
     * (Ceres `70d6efc7c7`, `include/ceres/solver.h:283`, default `1e-3`).
     *
     * @exclusiveMinimum 0
     */
    minRelativeDecrease?: number;

    /**
     * Initial trust-region radius (Ceres `70d6efc7c7`,
     * `include/ceres/solver.h:274`, default `1e4`).
     *
     * @exclusiveMinimum 0
     */
    initialRadius?: number;

    /**
     * Maximum trust-region radius (Ceres `70d6efc7c7`,
     * `include/ceres/solver.h:275`, default `1e16`).
     *
     * @exclusiveMinimum 0
     */
    maxRadius?: number;

    /**
     * Minimum trust-region radius before terminating with `minRadius`
     * (Ceres `70d6efc7c7`, `include/ceres/solver.h:279`, default `1e-32`).
     *
     * @exclusiveMinimum 0
     */
    minRadius?: number;

    /**
     * Lower clamp on Marquardt diagonal entries `diag(J^T J)`
     * (Ceres `70d6efc7c7`, `include/ceres/solver.h:291`, default `1e-6`).
     *
     * @exclusiveMinimum 0
     */
    minDiagonal?: number;

    /**
     * Upper clamp on Marquardt diagonal entries `diag(J^T J)`
     * (Ceres `70d6efc7c7`, `include/ceres/solver.h:292`, default `1e32`).
     *
     * @exclusiveMinimum 0
     */
    maxDiagonal?: number;

    /**
     * Maximum consecutive invalid linear steps before terminating with
     * `singular` (Ceres `70d6efc7c7`, `include/ceres/solver.h:298`,
     * default `5`).
     *
     * @type uint32
     * @minimum 1
     */
    maxConsecutiveInvalidSteps?: number;

    /**
     * Skip differentiating a final accepted iterate when the caller discards
     * the terminal primary Jacobian (for example when `admitted`,
     * `functionTolerance`, or `maxIterations` ends the descent).
     */
    skipFinalJacobian?: boolean;

    /**
     * The primary residual's length at which the primary counts as met, at `x`
     * with its Jacobian.
     *
     * Read borrowed current coordinates and the primary Jacobian and return a
     * finite nonnegative metre residual-norm threshold. The callback is
     * synchronous, leaves both inputs unchanged and is discarded after descent;
     * failures propagate.
     */
    tolerance: (
      x: readonly number[],
      J1: readonly (readonly number[])[],
    ) => number;

    /**
     * The Jacobian of the stacked `[primary, inequalities, secondary]`
     * residuals at `x`, rows by residual and columns by variable, in closed
     * form: for a revolute variable, its column of a point task is the joint's
     * world axis crossed with the point's offset from the joint,
     * `w x (p - o)`, read from one forward pass (pinocchio `b4a22836a5`,
     * `algorithm/frames.hxx`, `computeFrameJacobian`). When omitted, the
     * descent uses the reading's analytic columns and probes the remaining
     * coordinates.
     */
    jacobian?: (x: readonly number[]) => number[][];
  }

  /** Residuals of one candidate, metres. */
  export interface IReading {
    /**
     * The complete `[primary, inequalities, secondary]` Jacobian of this same
     * reading. Evaluate only at accepted points. Takes precedence over a
     * separate Jacobian callback and over individual columns.
     */
    jacobian?: () => number[][];

    /** The primary residual. */
    primary: number[];

    /**
     * Optional signed inequality violations in metres (`c_k(x) <= 0`
     * admissible, `c_k(x) > 0` violated). Active rows enter the linear primary
     * solve; all original inequalities enter the nonlinear merit evaluation.
     */
    inequalities?: readonly number[];

    /** The secondary residual; empty when there is none. */
    secondary: number[];

    /**
     * Derivatives from the same posed reading, evaluated only for an accepted
     * candidate and when the descent has no full Jacobian callback.
     *
     * Return one entry per variable, ordered as the coordinates. Each entry
     * stacks `[primary, inequalities, secondary]` derivatives in residual
     * order. Leave an entry undefined when that coordinate needs finite
     * differences. A projected probe at the accepted point reuses its residual.
     */
    jacobianColumns?: () => readonly (readonly number[] | undefined)[];
  }
}
