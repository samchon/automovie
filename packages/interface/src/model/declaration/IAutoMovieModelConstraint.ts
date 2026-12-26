import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelSource } from "./IAutoMovieModelSource";

/**
 * A linear row that couples dimensions: `minimum <= sum(term * dimension) <=
 * maximum`, such as two armrests and a seat that fit a total width.
 *
 * Rows on independent dimensions constrain the draw as earlier values become
 * known. Rows involving derived dimensions check the resolved result. A row
 * may mix units only through its coefficients.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelConstraint<Dimension extends string = string> {
  /**
   * Finite coefficient of each coupled dimension, as a number or as a formula over
   * numbers, such as the cosine of a stated angle. The row stays linear, so the
   * formula reads no dimension.
   */
  terms: Readonly<Partial<Record<Dimension, number | IAutoMovieModelDeclaration.IExpression<never>>>>;

  /** Least value of the sum; absent when unbounded below. */
  minimum?: number;

  /** Greatest value of the sum; absent when unbounded above. */
  maximum?: number;

  /** Excluded bounds, as a gap that must stay above zero; both are included when absent. */
  open?: "minimum" | "maximum" | "both";

  /**
   * The fit, support or anatomy that couples them, as a finding states it, or the
   * rule that the row was read in.
   */
  reason: string | IAutoMovieModelSource;
}
