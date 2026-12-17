import type { ISkirtEdge } from "./ISkirtEdge";

/** Largest positive engineering strain, excluding opposing-corner bending links. */
export function measureSkirtExtension(
  p: Float64Array,
  edges: readonly ISkirtEdge[],
): { stretch: number; edge: ISkirtEdge | undefined } {
  let stretch: number = 0;
  let edge: ISkirtEdge | undefined;
  for (const candidate of edges) {
    if (candidate.bend) continue;
    const i: number = 3 * candidate.a;
    const k: number = 3 * candidate.b;
    const extension: number = Math.hypot(p[i]! - p[k]!, p[i + 1]! - p[k + 1]!,
      p[i + 2]! - p[k + 2]!) / candidate.rest - 1;
    if (extension <= stretch) continue;
    edge = candidate;
    stretch = extension;
    if (!Number.isFinite(stretch)) break;
  }
  return { stretch, edge };
}
