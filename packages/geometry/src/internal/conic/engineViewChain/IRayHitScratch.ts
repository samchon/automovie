/**
 * Reusable synchronous scratch output for `solveChainRay` /
 * `solveCompiledArcRay` so callers read `(index, t, x, y, sided)` without
 * allocating a per-ray result object.
 */
export interface IRayHitScratch {
  index: number;
  t: number;
  x: number;
  y: number;
  sided: boolean;
}
