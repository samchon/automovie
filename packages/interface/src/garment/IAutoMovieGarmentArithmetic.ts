import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * Subtract the right figure from the left in their common unit, or
 * raise the left figure to a dimensionless exponent on the right.
 */
export interface IAutoMovieGarmentArithmetic {
  readonly type: "difference" | "power";
  readonly left: IAutoMovieGarmentDeclaration.Formula;
  readonly right: IAutoMovieGarmentDeclaration.Formula;
}
