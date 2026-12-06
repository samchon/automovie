import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IOutwardInterval } from "./IOutwardInterval";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

/** Enclose a difference by ordered endpoints, preserving both signs. */
export function subtractOutwardIntervals(
  a: IOutwardInterval,
  b: IOutwardInterval,
): IOutwardInterval {
  return encloseOutwardInterval(
    adjacentFloat64(a[0] - b[1], false),
    adjacentFloat64(a[1] - b[0], true),
  );
}
