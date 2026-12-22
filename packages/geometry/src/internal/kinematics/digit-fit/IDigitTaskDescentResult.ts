import type { DigitTaskDescentTermination } from "./DigitTaskDescentTermination";
import type { IDigitTaskDescentMetrics } from "./IDigitTaskDescentMetrics";

/**
 * Actual final accepted point, residuals, termination status and telemetry
 * retained until its caller releases them.
 */
export interface IDigitTaskDescentResult {
  /**
   * Final projected variables, in the original variable units and order.
   */
  readonly values: number[];

  /**
   * Primary residual at values, metres, with its original dimension.
   */
  readonly primary: readonly number[];

  /**
   * Secondary residual at values, metres, with its original dimension.
   */
  readonly secondary: readonly number[];

  /**
   * Original inequality values at values, metres (`<= 0` admissible).
   */
  readonly inequalities: readonly number[];

  /**
   * Primary derivatives at values, metres per variable unit, in
   * task-row/variable-column order.
   */
  readonly primaryJacobian: readonly (readonly number[])[];

  /**
   * Why the projected LM descent terminated.
   */
  readonly termination: DigitTaskDescentTermination;

  /**
   * Whether the linear system failed or produced consecutive invalid steps.
   */
  readonly singular: boolean;

  /**
   * Per-solve iteration, residual, Jacobian and residual-norm telemetry.
   */
  readonly metrics: IDigitTaskDescentMetrics;
}
