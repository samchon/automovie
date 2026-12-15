import type { IAutoMovieViewChain } from "@automovie/interface";

import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { compileChainSection } from "./compileChainSection";
import { solveChainRay } from "./solveChainRay";

/**
 * Find where a phase's ray meets the chain.
 *
 * The one owner of phase reduction, arc lookup and point. Returns `null` for a
 * faulted chain or no admitted root.
 */
export function read(
  section: IAutoMovieViewChain.ISection,
  phi: number,
): IAutoMovieViewChain.IRead | null {
  const compiled: ICompiledChainSection | null = compileChainSection(section);
  if (compiled === null) return null;
  if (!solveChainRay(compiled, phi)) return null;
  return {
    index: CHAIN_RAY_HIT.index,
    t: CHAIN_RAY_HIT.t,
    point: [CHAIN_RAY_HIT.x, CHAIN_RAY_HIT.y],
    sided: CHAIN_RAY_HIT.sided,
  };
}
