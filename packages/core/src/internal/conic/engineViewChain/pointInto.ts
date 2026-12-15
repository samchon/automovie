import type { IAutoMovieViewChain } from "@automovie/interface";

import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { compileChainSection } from "./compileChainSection";
import { solveChainRay } from "./solveChainRay";

/**
 * Zero-allocation `D0` ray evaluation writing `(u, v)` into `out[offset]` and
 * `out[offset + 1]`. Returns `false` when the chain is faulted or has no
 * admitted root.
 */
export function pointInto(
  section: IAutoMovieViewChain.ISection,
  phi: number,
  out: Float64Array,
  offset: number,
): boolean {
  const compiled: ICompiledChainSection | null = compileChainSection(section);
  if (compiled === null) return false;
  if (!solveChainRay(compiled, phi)) return false;
  out[offset] = CHAIN_RAY_HIT.x;
  out[offset + 1] = CHAIN_RAY_HIT.y;
  return true;
}
