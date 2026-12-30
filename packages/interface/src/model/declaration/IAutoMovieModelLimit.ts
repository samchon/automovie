import type { AutoMovieModelUnit } from "./AutoMovieModelUnit";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelSource } from "./IAutoMovieModelSource";

/**
 * Feasible range of an author's value that is never drawn, such as the energy
 * that breaks a pane.
 *
 * A named bound reads a resolved dimension in the same unit. It cannot
 * depend on the bounded field, even indirectly. A value out of the range is one error at
 * the fixed field with its resolved feasible interval, and the model keeps the value.
 * An absent optional field stays absent.
 */
export interface IAutoMovieModelLimit<Dimension extends string = string> {
  /**
   * Require an authored value where no band, figure or law supplies the dimension.
   *
   * Report its absence at the fixed field independently of errors in other
   * choices or unresolved bounds. Omit for an optional measurement.
   */
  required?: true;

  /** Constant expression or named lower bound in `unit`, or null when unbounded below. */
  minimum: IAutoMovieModelDeclaration.IExpression<never> | Dimension | null;

  /** Literal or named upper bound in `unit`, or null when unbounded above. */
  maximum: number | Dimension | null;

  /** Excluded finite bounds; both are included when absent. */
  open?: "minimum" | "maximum" | "both";

  /** True for a count: a value that is no whole number is reported at the fixed field. */
  whole?: true;

  /** Measurement unit of both bounds. */
  unit: AutoMovieModelUnit;

  /** The rule that the range was read in, or the geometric or physical reason in a sentence. */
  source: string | IAutoMovieModelSource;
}
