import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import { compileChainSection } from "./compileChainSection";
import { solveChainRay } from "./solveChainRay";

const CHAIN_RAY_HIT = AutoMovieGeometryConicOperations.CHAIN_RAY_HIT;
/**
 * Prepare the reader that finds where a phase's ray meets the chain.
 *
 * The one owner of phase reduction, arc lookup and point. The reader returns
 * `null` for a faulted chain or no admitted root.
 */
export function read(
  section: IAutoMovieViewChain.ISection,
): (phi: number) => IAutoMovieViewChain.IRead | null {
  const compiled: ICompiledChainSection | null = compileChainSection(section);
  return (phi: number): IAutoMovieViewChain.IRead | null =>
    compiled === null || !solveChainRay(compiled, phi)
      ? null
      : {
          index: CHAIN_RAY_HIT.index,
          t: CHAIN_RAY_HIT.t,
          point: [CHAIN_RAY_HIT.x, CHAIN_RAY_HIT.y],
          sided: CHAIN_RAY_HIT.sided,
        };
}

type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;
