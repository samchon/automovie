import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IOutwardInterval } from "./IOutwardInterval";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

/** Enclose a quotient by a positive denominator interval, with no pole. */
export function divideOutwardIntervals(
  a: IOutwardInterval,
  b: IOutwardInterval,
): IOutwardInterval {
  if (b[0] <= 0) throw new Error("enclosure denominator is not positive");
  const quotients: number[] = [
    a[0] / b[0],
    a[0] / b[1],
    a[1] / b[0],
    a[1] / b[1],
  ];
  return encloseOutwardInterval(
    adjacentFloat64(Math.min(...quotients), false),
    adjacentFloat64(Math.max(...quotients), true),
  );
}
