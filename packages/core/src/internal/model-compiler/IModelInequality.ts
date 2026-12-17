import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** `sum(term * dimension) + constant >= 0` over the dimensions still open. */
export interface IModelInequality {
  /** Nonzero coefficient of each open dimension. */
  readonly terms: ReadonlyMap<string, number>;

  /** The constant term. */
  readonly constant: number;

  /** The declared rows it follows from; empty when only bands give it. */
  readonly rows: ReadonlySet<IAutoMovieModelConstraint>;
}
