import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether a world-space segment meets an axis-aligned box (slab clipping).
 */
export function segmentMeetsBox(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  min: IAutoMovieVector3,
  max: IAutoMovieVector3,
): boolean {
  let lower: number = 0;
  let upper: number = 1;
  for (const axis of ["x", "y", "z"] as const) {
    const start: number = from[axis];
    const slope: number = to[axis] - start;
    // Parallel to this pair of slabs: the whole segment shares one coordinate,
    // so the slab decides it outright and there is no crossing to narrow with.
    if (slope === 0) {
      if (start < min[axis] || start > max[axis]) return false;
      continue;
    }
    const first: number = (min[axis] - start) / slope;
    const second: number = (max[axis] - start) / slope;
    lower = Math.max(lower, Math.min(first, second));
    upper = Math.min(upper, Math.max(first, second));
    if (lower > upper) return false;
  }
  return true;
}
