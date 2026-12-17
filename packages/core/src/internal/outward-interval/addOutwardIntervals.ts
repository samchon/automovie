import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IOutwardInterval } from "./IOutwardInterval";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

/**
 * Enclose a sum one adjacent value outward.
 *
 * This covers the exact finite sum, subnormal rounding included.
 */
export function addOutwardIntervals(
  a: IOutwardInterval,
  b: IOutwardInterval,
): IOutwardInterval {
  return encloseOutwardInterval(
    adjacentFloat64(a[0] + b[0], false),
    adjacentFloat64(a[1] + b[1], true),
  );
}
