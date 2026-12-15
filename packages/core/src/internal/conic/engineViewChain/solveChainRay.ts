import type { ICompiledChainSection } from "./ICompiledChainSection";
import { solveCompiledArcRay } from "./solveCompiledArcRay";

const TWO_PI: number = 2 * Math.PI;

/**
 * Reduce `phi`, binary-search the owning arc, and solve the ray intersection
 * into {@link CHAIN_RAY_HIT} with zero heap allocations.
 */
export function solveChainRay(
  compiled: ICompiledChainSection,
  phi: number,
): boolean {
  const first: number = compiled.first;
  let offset: number = (phi - first) % TWO_PI;
  if (offset < 0) offset += TWO_PI;
  const p: number = first + offset;

  // The last arc whose span starts at or before p: a join phase reads the arc starting there.
  const spanStart: Float64Array = compiled.spanStart;
  let lo: number = 0;
  let hi: number = compiled.count - 1;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (spanStart[mid]! <= p) lo = mid;
    else hi = mid - 1;
  }
  return solveCompiledArcRay(compiled, lo, p, Math.cos(p), Math.sin(p));
}
