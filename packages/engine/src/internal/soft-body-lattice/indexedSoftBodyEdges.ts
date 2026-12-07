import type { ISoftClothEdge } from "../soft-body-topology/ISoftClothEdge";
import type { ISoftBodyEdge } from "./ISoftBodyEdge";

/** Bind each indexed stretch edge to one multiplier at its lower particle. */
export function indexedSoftBodyEdges(
  count: number,
  edges: readonly ISoftClothEdge[],
): ISoftBodyEdge[][] {
  const out: ISoftBodyEdge[][] = Array.from(
    { length: count },
    (): ISoftBodyEdge[] => [],
  );
  for (const [slot, { vertices, length }] of edges.entries()) {
    const [a, b]: [number, number] = vertices;
    out[a]!.push({ at: 0, slot, other: b, rest: length, family: 0 });
  }
  return out;
}
