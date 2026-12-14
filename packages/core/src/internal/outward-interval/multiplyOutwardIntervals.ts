import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import type { IOutwardInterval } from "./IOutwardInterval";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

/** Enclose a product by its four endpoint products. */
export function multiplyOutwardIntervals(
  a: IOutwardInterval,
  b: IOutwardInterval,
): IOutwardInterval {
  const products: number[] = [
    a[0] * b[0],
    a[0] * b[1],
    a[1] * b[0],
    a[1] * b[1],
  ];
  return encloseOutwardInterval(
    adjacentFloat64(Math.min(...products), false),
    adjacentFloat64(Math.max(...products), true),
  );
}
