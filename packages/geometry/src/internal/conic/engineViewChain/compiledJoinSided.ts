import type { ICompiledChainSection } from "./ICompiledChainSection";
import { chainEndpointCurvature } from "./chainEndpointCurvature";

/** Compare the incoming and outgoing curvature once for a sampled join. */
export function compiledJoinSided(
  section: ICompiledChainSection,
  index: number,
): boolean {
  const flags: Uint8Array = (section.sidedJoin ??= new Uint8Array(
    section.count,
  ).fill(2));
  if (flags[index] === 2) {
    const before: number = end(
      index === 0 ? section.count - 1 : index - 1,
      true,
    );
    flags[index] = before !== end(index, false) ? 1 : 0;
  }
  return flags[index] === 1;

  function end(arc: number, last: boolean): number {
    const a: Float64Array = section.arcs;
    const base: number = arc << 3;
    const x: number = a[base + 3]!;
    const y: number = a[base + 4]!;
    const w: number = a[base + 7]!;
    const ux: number = x - a[base + 1]!;
    const uy: number = y - a[base + 2]!;
    const vx: number = a[base + 5]! - x;
    const vy: number = a[base + 6]! - y;
    return chainEndpointCurvature(
      ux * vy - uy * vx,
      2 * w * w,
      last ? vx : ux,
      last ? vy : uy,
    );
  }
}
