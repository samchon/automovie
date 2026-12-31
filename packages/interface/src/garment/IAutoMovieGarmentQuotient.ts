import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/** Divide two figures. Equal units give a dimensionless ratio. */
export interface IAutoMovieGarmentQuotient {
  readonly type: "quotient";

  readonly numerator: IAutoMovieGarmentDeclaration.Formula;

  /** A zero divisor leaves the figure unavailable with a finding. */
  readonly denominator: IAutoMovieGarmentDeclaration.Formula;
}
