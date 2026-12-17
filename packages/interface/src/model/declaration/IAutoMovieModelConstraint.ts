/**
 * A linear row that couples dimensions: `minimum <= sum(term * dimension) <=
 * maximum`, such as two armrests and a seat that fit a total width.
 *
 * The draw takes every coupled value from the range the row leaves once the
 * author's and the earlier values are known. A row may mix units only through
 * its coefficients.
 *
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelConstraint<Dimension extends string = string> {
  /** Finite coefficient of each coupled dimension. */
  terms: Readonly<Partial<Record<Dimension, number>>>;

  /** Least value of the sum; absent when unbounded below. */
  minimum?: number;

  /** Greatest value of the sum; absent when unbounded above. */
  maximum?: number;

  /** The fit, support or anatomy that couples them, as a refusal states it. */
  reason: string;
}
