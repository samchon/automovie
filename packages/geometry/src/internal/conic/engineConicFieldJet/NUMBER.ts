import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";


/** Scalar algebra with ordinary `Math` semantics. */
export const NUMBER: IAutoMovieConicFieldJet.IAlgebra<number> = {
  /** Identity primal reading. */
  value: (input: number): number => input,

  /** Coordinate-independent numeric scalar. */
  constant: (value: number): number => value,

  /** Numeric sum. */
  add: (a: number, b: number): number => a + b,

  /** Numeric difference. */
  subtract: (a: number, b: number): number => a - b,

  /** Numeric product. */
  multiply: (a: number, b: number): number => a * b,

  /** Numeric quotient. */
  divide: (a: number, b: number): number => a / b,

  /** Numeric square root. */
  sqrt: Math.sqrt,

  /** Numeric cube root. */
  cbrt: Math.cbrt,

  /** Numeric natural logarithm. */
  log: Math.log,

  /** Numeric exponential. */
  exp: Math.exp,
};
