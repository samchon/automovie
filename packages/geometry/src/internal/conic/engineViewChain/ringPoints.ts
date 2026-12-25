import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import { compileChainSection } from "./compileChainSection";

const CHAIN_RAY_HIT = AutoMovieGeometryConicOperations.CHAIN_RAY_HIT;
type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;
const locateCompiledArc = AutoMovieGeometryConicOperations.locateCompiledArc;
const solveCompiledArcRay = AutoMovieGeometryConicOperations.solveCompiledArcRay;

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
    const phi: number = phis[i]!;
    const c: number = cosPhi[i]!;
    const s: number = sinPhi[i]!;
    if (!Number.isFinite(phi) || !Number.isFinite(c) || !Number.isFinite(s))
      return false;
    let offset: number = (phi - first) % TWO_PI;
    if (offset < 0) offset += TWO_PI;
    const p: number = first + offset;

    const index: number = locateCompiledArc(spanStart, count, p, cursor);
    cursor = index;

    if (!solveCompiledArcRay(compiled, index, p, c, s))
      return false;
    const outOff: number = 2 * i;
    outUV[outOff] = CHAIN_RAY_HIT.x;
    outUV[outOff + 1] = CHAIN_RAY_HIT.y;
  }
  return true;
}
