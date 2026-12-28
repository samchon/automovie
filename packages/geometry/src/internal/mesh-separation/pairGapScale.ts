import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

/** Largest coordinate span whose fourth-power determinants stay within binary64. */
const SAFE_SPAN: number = powerOfTwo(230);

/** Largest span brought safely below `2^200` by scaling by `2^-500`. */
const MID_SPAN: number = powerOfTwo(700);

const MID_SCALE: number = powerOfTwo(-500);
const HIGH_SCALE: number = powerOfTwo(-850);

/**
 * Choose an exact power-of-two scale factor for comparing two triangles so
 * dot products and quartic determinants cannot overflow binary64.
 *
 * Returns `1` on the common unscaled path when every inter-box coordinate
 * difference lies within `2^230`.
 */
export function pairGapScale(
  a: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
  b: Pick<IAutoMovieMeshQueryHierarchy.IEntry, "low" | "high">,
): number {
  const al: readonly number[] = a.low;
  const ah: readonly number[] = a.high;
  const bl: readonly number[] = b.low;
  const bh: readonly number[] = b.high;
  const span: number = Math.max(
    Math.abs(ah[0]! - bl[0]!),
    Math.abs(bh[0]! - al[0]!),
    Math.abs(ah[1]! - bl[1]!),
    Math.abs(bh[1]! - al[1]!),
    Math.abs(ah[2]! - bl[2]!),
    Math.abs(bh[2]! - al[2]!),
    ah[0]! - al[0]!,
    ah[1]! - al[1]!,
    ah[2]! - al[2]!,
    bh[0]! - bl[0]!,
    bh[1]! - bl[1]!,
    bh[2]! - bl[2]!,
  );
  if (span <= SAFE_SPAN) return 1;
  return span <= MID_SPAN ? MID_SCALE : HIGH_SCALE;
}
