import type { Expr } from "./Expr";

/** One seven-segment glyph bar positioned and sized as shares of display height. */
export interface IClockStroke {
  readonly x: Expr;
  readonly y: Expr;
  readonly width: Expr;
  readonly height: Expr;
}
