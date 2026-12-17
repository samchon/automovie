import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IOutwardInterval } from "./IOutwardInterval";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

/**
 * Enclose a square root by the roots of its two ends. A part below zero, which
 * only an enclosure's own width adds, is clipped (the rule of Boost.Interval's
 * `sqrt`, `arith2.hpp`).
 */
export function sqrtOutwardInterval(a: IOutwardInterval): IOutwardInterval {
  if (a[1] < 0) throw new Error("enclosure has no real square root");
  return encloseOutwardInterval(
    a[0] <= 0 ? 0 : adjacentFloat64(Math.sqrt(a[0]), false),
    adjacentFloat64(Math.sqrt(a[1]), true),
  );
}
