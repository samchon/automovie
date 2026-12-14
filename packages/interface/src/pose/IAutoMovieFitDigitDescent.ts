/** What one descent reads. */
export namespace IAutoMovieFitDigitDescent {
  /** What one descent reads. */
  export interface IProps {
    /** The start, the variables' values. */
    start: readonly number[];

    /**
     * Both residuals at `x`, metres.
     *
     * Synchronously return finite metre residual vectors of fixed lengths for
     * borrowed coordinate values: a nonempty primary, and a secondary that an
     * empty vector disables. Leave coordinates unchanged and propagate
     * failures. Reads include finite-difference probes for columns without
     * a derivative.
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
     * Positive finite variable resolution: the finite-difference step and the
     * stop.
     *
     * @exclusiveMinimum 0
     */
    step: number;

    /**
     * Stop a primary-only feasibility search as soon as its residual norm
     * meets tolerance. Omit for a closest fit at variable resolution.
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
     * unbounded descent to resolution or admission.
     *
     * @minimum 0
     */
    maxIterations?: number;

    /**
     * Optional Ceres `function_tolerance` relative cost-change stop for a
     * primary-only descent: stop when an accepted step reduces squared
     * residual by at most `functionTolerance * previousSquared`.
     *
     * @minimum 0
     */
    functionTolerance?: number;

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
     * The Jacobian of the stacked primary and secondary residuals at `x`, rows
     * by residual and columns by variable, in closed form: for a revolute
     * variable, its column of a point task is the joint's world axis crossed
     * with the point's offset from the joint, `w x (p - o)`, read from one
     * forward pass (pinocchio b4a2283, `algorithm/frames.hpp`,
     * `getFrameJacobian`). When omitted, the descent uses the reading's
     * analytic columns and probes the remaining coordinates.
     */
    jacobian?: (x: readonly number[]) => number[][];
  }

  /** Both residuals of one candidate, metres. */
  export interface IReading {
    /**
     * The complete primary and secondary Jacobian of this same reading.
     * Evaluate only at accepted points. Takes precedence over a separate
     * Jacobian callback and over individual columns.
     */
    jacobian?: () => number[][];

    /** The primary residual. */
    primary: number[];

    /** The secondary residual; empty when there is none. */
    secondary: number[];

    /**
     * Derivatives from the same posed reading, evaluated only for an accepted
     * candidate and when the descent has no full Jacobian callback.
     *
     * Return one entry per variable, ordered as the coordinates. Each entry
     * stacks primary then secondary derivatives in residual order. Leave an
     * entry undefined when that coordinate needs finite differences. A projected probe at the accepted point reuses its residual.
     */
    jacobianColumns?: () => readonly (readonly number[] | undefined)[];
  }
}
