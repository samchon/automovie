import type { IRayHitScratch } from "./IRayHitScratch";

/**
 * Synchronous scratch record populated by `solveChainRay` and
 * `solveCompiledArcRay` to avoid per-ray result allocations.
 */
export const CHAIN_RAY_HIT: IRayHitScratch = {
  index: 0,
  t: 0,
  x: 0,
  y: 0,
  sided: false,
};
