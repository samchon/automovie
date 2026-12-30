import type { IAutoMovieCountedGroup } from "./IAutoMovieCountedGroup";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelSource } from "./IAutoMovieModelSource";

/**
 * A linear row that couples dimensions: `minimum <= sum(term * dimension) <=
 * maximum`, such as two armrests and a seat that fit a total width.
 *
 * Rows on independent dimensions constrain the draw as earlier values become
 * known. Rows involving derived dimensions check the resolved result. A row
 * may mix units only through its coefficients. Each bound can be a formula
 * over constants. It reads no dimensions, so the row stays linear.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelConstraint<Dimension extends string = string> {
  /**
   * Apply this row only if every listed count meets its bounds, budget
   * and divisibility rule. Reuse the groups' count declarations so each invalid
   * input is reported by its group. An absent or empty list always applies.
   */
  readonly requires?: readonly IAutoMovieCountedGroup.ICount[];

  /**
   * Finite coefficient of each coupled dimension, as a number or as a formula over
   * numbers, such as the cosine of a stated angle. The row stays linear, so the
   * formula reads no dimension.
   */
  terms: Readonly<Partial<Record<Dimension, number | IAutoMovieModelDeclaration.IExpression<never>>>>;

  /** Least value of the sum; absent when unbounded below. */
  minimum?: IAutoMovieModelDeclaration.IExpression<never>;

  /** Greatest value of the sum; absent when unbounded above. */
  maximum?: IAutoMovieModelDeclaration.IExpression<never>;

  /** Excluded bounds, as a gap that must stay above zero; both are included when absent. */
  open?: "minimum" | "maximum" | "both";

  /**
   * The fit, support or anatomy that couples them, as a finding states it, or the
   * rule that the row was read in.
   */
  reason: string | IAutoMovieModelSource;
}
