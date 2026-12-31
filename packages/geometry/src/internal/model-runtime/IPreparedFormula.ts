import type { IFormulaEnclosure } from "./IFormulaEnclosure";

/** Prepared coupling formula compiled once for repeated point evaluation and certified interval enclosure. */
export interface IPreparedFormula {
  /** Whether the formula is globally affine in the leader with no domain restrictions. */
  readonly affine: boolean;

  /** Exact quadratic coefficients `a * x^2 + b * x + c` (`a !== 0`) when globally quadratic. */
  readonly quadratic?: { readonly a: number; readonly b: number; readonly c: number };

  /** Sorted exact kink locations when globally continuous piecewise-affine (`min`/`max` of affines). */
  readonly piecewiseAffineKinks?: readonly number[];

  /** Evaluate the formula at one leader value with the same semantics as `readFormula`. */
  read(leader: number): number;

  /** Enclose value, derivative and domain over `[lo, hi]` with outward rounding. */
  enclose(lo: number, hi: number): IFormulaEnclosure;

  /**
   * Outward upper bound on the maximum intermediate operand magnitude reached
   * while evaluating the AST on `[lo, hi]`, or `Infinity` if unbounded/overflowing.
   */
  maxMagnitude(lo: number, hi: number): number;
}
