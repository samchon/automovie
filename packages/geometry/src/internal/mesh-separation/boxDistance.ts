import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Euclidean distance between two boxes without squaring overflow.
 */
export function boxDistance(
  a: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
  b: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
): number {
  const al: readonly number[] = a.low;
  const ah: readonly number[] = a.high;
  const bl: readonly number[] = b.low;
  const bh: readonly number[] = b.high;
  const d0: number = Math.max(0, al[0]! - bh[0]!, bl[0]! - ah[0]!);
  const d1: number = Math.max(0, al[1]! - bh[1]!, bl[1]! - ah[1]!);
  const d2: number = Math.max(0, al[2]! - bh[2]!, bl[2]! - ah[2]!);
  return hypotBinary64(d0, d1, d2);
}
