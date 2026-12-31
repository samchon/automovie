import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

import { pairGapScale } from "./pairGapScale";

/**
 * Order child pairs whose squared box distances saturate.
 * Scale before subtraction so opposite extreme endpoints do not feed an
 * overflowing displacement to the length routine.
 */
export function boxDistance(
  a: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
  b: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
): number {
  const al: readonly number[] = a.low;
  const ah: readonly number[] = a.high;
  const bl: readonly number[] = b.low;
  const bh: readonly number[] = b.high;
  const scale: number = pairGapScale(a, b);
  const d0: number = Math.max(0, al[0]! * scale - bh[0]! * scale, bl[0]! * scale - ah[0]! * scale);
  const d1: number = Math.max(0, al[1]! * scale - bh[1]! * scale, bl[1]! * scale - ah[1]! * scale);
  const d2: number = Math.max(0, al[2]! * scale - bh[2]! * scale, bl[2]! * scale - ah[2]! * scale);
  return hypotBinary64(d0, d1, d2) / scale;
}
