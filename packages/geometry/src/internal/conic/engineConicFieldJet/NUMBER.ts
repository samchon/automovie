import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import { cbrtBinary64, expBinary64, logBinary64 } from "../../binary64/binary64Operations";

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
  cbrt: cbrtBinary64,

  /** Numeric natural logarithm. */
  log: logBinary64,

  /** Numeric exponential. */
  exp: expBinary64,
};
