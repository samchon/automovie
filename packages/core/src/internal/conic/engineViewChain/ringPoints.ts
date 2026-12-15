import type { IAutoMovieViewChain } from "@automovie/interface";

import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { compileChainSection } from "./compileChainSection";
import { solveCompiledArcRay } from "./solveCompiledArcRay";

const TWO_PI: number = 2 * Math.PI;

/**
 * Batch-evaluate an entire ring of phase rays on one prepared view chain
 * (`D0` kernel), writing interleaved `(u, v)` pairs into `outUV`.
 *
 * Uses a monotone arc cursor (`O(K + P)` for monotone rings) with automatic
 * binary-search fallback on wrapped or non-monotone phases, and consumes
 * caller-precomputed `(cosPhi, sinPhi)` unit rays to eliminate redundant
 * trigonometric evaluations across rings sharing one phase grid.
 *
 * Returns `false` if the section is faulted, lengths are inconsistent, or any
 * phase yields no admitted root.
 */
export function ringPoints(
  section: IAutoMovieViewChain.ISection,
  phis: ArrayLike<number>,
  cosPhi: ArrayLike<number>,
  sinPhi: ArrayLike<number>,
  outUV: Float64Array,
): boolean {
  const compiled: ICompiledChainSection | null = compileChainSection(section);
  if (compiled === null) return false;
  const n: number = phis.length;
  if (
    cosPhi.length < n ||
    sinPhi.length < n ||
    outUV.length < 2 * n
  )
    return false;
  const count: number = compiled.count;
  const first: number = compiled.first;
  const spanStart: Float64Array = compiled.spanStart;
  let cursor: number = 0;
  for (let i: number = 0; i < n; ++i) {
    let offset: number = (phis[i]! - first) % TWO_PI;
    if (offset < 0) offset += TWO_PI;
    const p: number = first + offset;

    // Fast O(1) cursor check for monotone rings; binary-search fallback otherwise.
    let index: number = cursor;
    if (
      !(
        spanStart[index]! <= p &&
        (index + 1 === count || p < spanStart[index + 1]!)
      )
    ) {
      if (
        index + 1 < count &&
        spanStart[index + 1]! <= p &&
        (index + 2 === count || p < spanStart[index + 2]!)
      ) {
        index += 1;
      } else {
        let lo: number = 0;
        let hi: number = count - 1;
        while (lo < hi) {
          const mid: number = (lo + hi + 1) >> 1;
          if (spanStart[mid]! <= p) lo = mid;
          else hi = mid - 1;
        }
        index = lo;
      }
      cursor = index;
    }

    if (!solveCompiledArcRay(compiled, index, p, cosPhi[i]!, sinPhi[i]!))
      return false;
    const outOff: number = 2 * i;
    outUV[outOff] = CHAIN_RAY_HIT.x;
    outUV[outOff + 1] = CHAIN_RAY_HIT.y;
  }
  return true;
}
