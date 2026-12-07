import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The outline's extent along a horizontal axis.
 */
export function readStaggerSwingBowExtent(
  points: readonly IAutoMovieVector3[],
  axis: IAutoMovieVector3,
): [number, number] {
  let lo: number = Infinity;
  let hi: number = -Infinity;
  for (const p of points) {
    const d: number = p.x * axis.x + p.z * axis.z;
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  return [lo, hi];
}
