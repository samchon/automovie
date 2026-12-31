import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";

/**
 * Unary function of a figure.
 *
 * Inverse trigonometric functions read ratios and return degrees. Roots
 * divide unit exponents. Logarithm, exponential and floor read and return
 * plain numbers. Report a domain error at the operand.
 */
export interface IAutoMovieGarmentFunction {
  readonly type: "asin" | "acos" | "atan" | "sqrt" | "cbrt" | "ln" | "exp" | "floor";
  readonly of: IAutoMovieGarmentDeclaration.Formula;
}
