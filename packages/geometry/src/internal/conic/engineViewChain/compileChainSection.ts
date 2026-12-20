import type { AutoMovieGeometryConicOperations } from "../../../operations/AutoMovieGeometryConicOperations";
import type { IAutoMovieViewChain } from "@automovie/interface";

import { COMPILED_CHAIN_SECTIONS } from "./COMPILED_CHAIN_SECTIONS";

type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;

/**
 * Pack each arc's data on the section's first read.
 *
 * Faulted and empty sections have no readable arcs and return `null`.
 */
export function compileChainSection(
  section: IAutoMovieViewChain.ISection,
): ICompiledChainSection | null {
  if (section.fault !== null) return null;
  const cached: ICompiledChainSection | undefined =
    COMPILED_CHAIN_SECTIONS.get(section);
  if (cached !== undefined) return cached;
  const arcs: IAutoMovieViewChain.IArc[] = section.arcs;
  const count: number = arcs.length;
  if (count === 0) return null;
  const joins: IAutoMovieViewChain.IJoin[] = section.joins;
  const spanStart: Float64Array = new Float64Array(count);
  const packedArcs: Float64Array = new Float64Array(count << 3);
  const sidedJoin: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    const arc: IAutoMovieViewChain.IArc = arcs[i]!;
    const base: number = i << 3;
    spanStart[i] = arc.span[0];
    packedArcs[base] = arc.span[1];
    packedArcs[base + 1] = arc.start[0];
    packedArcs[base + 2] = arc.start[1];
    packedArcs[base + 3] = arc.control[0];
    packedArcs[base + 4] = arc.control[1];
    packedArcs[base + 5] = arc.end[0];
    packedArcs[base + 6] = arc.end[1];
    packedArcs[base + 7] = arc.weight;
    const join: IAutoMovieViewChain.IJoin | undefined = joins[i];
    sidedJoin[i] = join !== undefined && join.before !== join.after ? 1 : 0;
  }
  const compiled: ICompiledChainSection = {
    count,
    first: spanStart[0]!,
    spanStart,
    arcs: packedArcs,
    sidedJoin,
  };
  COMPILED_CHAIN_SECTIONS.set(section, compiled);
  return compiled;
}
