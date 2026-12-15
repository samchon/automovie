import type {
  AutoMovieVector2Tuple,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { CHAIN_RAY_HIT } from "./CHAIN_RAY_HIT";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { compileChainSection } from "./compileChainSection";
import { solveChainRay } from "./solveChainRay";

/**
 * Evaluate the point where a phase's ray meets a prepared view chain (`D0`
 * kernel — skips station/phase automatic differentiation entirely).
 *
 * Returns `null` for a faulted chain or no admitted root.
 */
export function point(
  section: IAutoMovieViewChain.ISection,
  phi: number,
): AutoMovieVector2Tuple | null {
  const compiled: ICompiledChainSection | null = compileChainSection(section);
  if (compiled === null) return null;
  if (!solveChainRay(compiled, phi)) return null;
  return [CHAIN_RAY_HIT.x, CHAIN_RAY_HIT.y];
}
