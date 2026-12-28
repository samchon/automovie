import type { IFormulaEnclosure } from "./IFormulaEnclosure";

/** Prepared coupling formula compiled once for repeated point evaluation and certified interval enclosure. */
export interface IPreparedFormula {
  /** Whether the formula is globally affine in the leader with no domain restrictions. */
  readonly affine: boolean;

  /** Evaluate the formula at one leader value with the same semantics as `readFormula`. */
  read(leader: number): number;

  /** Enclose value, derivative and domain over `[lo, hi]` with outward rounding. */
  enclose(lo: number, hi: number): IFormulaEnclosure;
}
