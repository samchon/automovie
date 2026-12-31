import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { upperSum } from "../../shape-separation/upperSum";

/**
 * Bound the displacement from a chart sample in mm to its published metre
 * coordinates. The one-norm dominates the Euclidean norm. Expanding 1000 as
 * 1024 - 16 - 8 keeps every multiplication exact, even for subnormal values.
 */
export function boundAtlasVertex64(
  sample: AutoMovieVector3Tuple,
  positions: readonly number[],
  offset: number,
): number {
  let total: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    const m: number = positions[offset + i]!;
    const scaled: number = m * 1024;
    // The leading power of two can overflow for extreme metre coordinates.
    if (Math.abs(scaled) === Infinity) return Infinity;
    const mm: number = sample[i]!;
    const hi: number = upperSum(upperSum(upperSum(mm, -scaled), 16 * m), 8 * m);
    const lo: number = upperSum(upperSum(upperSum(-mm, scaled), -16 * m), -8 * m);
    total = upperSum(total, Math.max(hi, lo));
  }
  return total;
}
