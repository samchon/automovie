import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { upperSum } from "../shape-separation/upperSum";

/** Round toward the box, preserving exact integer squares and touching boxes. */
function square(a: number, b: number, c: number, d: number): number {
  const distance: number = a > b ? -upperSum(-a, b) : c > d ? -upperSum(-c, d) : 0;
  const value: number = distance * distance;
  if (value === 0 || (Number.isInteger(distance) && Number.isSafeInteger(value))) return value;
  // Saturate a squared lower bound when only the linear distance fits.
  return value === Infinity ? Number.MAX_VALUE : adjacentFloat64(value, false);
}

/**
 * Squared distance between two boxes, a lower bound for anything inside them.
 */
export function boxDistance2(
  a: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
  b: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
): number {
  const al: readonly number[] = a.low;
  const ah: readonly number[] = a.high;
  const bl: readonly number[] = b.low;
  const bh: readonly number[] = b.high;
  const x: number = square(al[0]!, bh[0]!, bl[0]!, ah[0]!);
  const y: number = square(al[1]!, bh[1]!, bl[1]!, ah[1]!);
  const z: number = square(al[2]!, bh[2]!, bl[2]!, ah[2]!);
  if (x === 0 && y === 0) return z;
  return -upperSum(upperSum(-x, -y), -z);
}
