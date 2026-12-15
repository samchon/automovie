import type { IAutoMovieViewChain } from "@automovie/interface";

import { COMPILED_CHAIN_SECTIONS } from "./COMPILED_CHAIN_SECTIONS";
import type { ICompiledChainSection } from "./ICompiledChainSection";

/**
 * Return the cached SoA representation of a valid view chain section, or `null`
 * for a faulted or empty section. Lazily compiles sections created outside `of`.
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
  const spanEnd: Float64Array = new Float64Array(count);
  const p0x: Float64Array = new Float64Array(count);
  const p0y: Float64Array = new Float64Array(count);
  const ax: Float64Array = new Float64Array(count);
  const ay: Float64Array = new Float64Array(count);
  const p2x: Float64Array = new Float64Array(count);
  const p2y: Float64Array = new Float64Array(count);
  const weight: Float64Array = new Float64Array(count);
  const sidedJoin: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    const arc: IAutoMovieViewChain.IArc = arcs[i]!;
    spanStart[i] = arc.span[0];
    spanEnd[i] = arc.span[1];
    p0x[i] = arc.start[0];
    p0y[i] = arc.start[1];
    ax[i] = arc.control[0];
    ay[i] = arc.control[1];
    p2x[i] = arc.end[0];
    p2y[i] = arc.end[1];
    weight[i] = arc.weight;
    const join: IAutoMovieViewChain.IJoin | undefined = joins[i];
    sidedJoin[i] = join !== undefined && join.before !== join.after ? 1 : 0;
  }
  const compiled: ICompiledChainSection = {
    count,
    first: spanStart[0]!,
    spanStart,
    spanEnd,
    p0x,
    p0y,
    ax,
    ay,
    p2x,
    p2y,
    weight,
    sidedJoin,
  };
  COMPILED_CHAIN_SECTIONS.set(section, compiled);
  return compiled;
}
