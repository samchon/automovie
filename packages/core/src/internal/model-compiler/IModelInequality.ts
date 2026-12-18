import type { IAutoMovieModelConstraint } from "@automovie/interface";

/**
 * `sum(term * dimension) + constant >= 0` over the dimensions still open, or
 * `= 0` for an equality.
 */
export interface IModelInequality {
  /** True when the sum must equal zero. */
  readonly equality: boolean;

  /** Nonzero coefficient of each open dimension. */
  readonly terms: ReadonlyMap<string, number>;

  /** The constant term. */
  readonly constant: number;

  /** The declared rows it follows from; empty when only bands give it. */
  readonly rows: ReadonlySet<IAutoMovieModelConstraint>;
}
