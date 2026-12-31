import type { IEdge } from "./IEdge";
import type { DeclarationKinds } from "./inputs/DeclarationKinds";
import { durabilityOf } from "./inputs/durabilityOf";

/** Compute the Salsa durability tier of a record from its recorded edges. */
export function durabilityOfEdges(
  edges: readonly IEdge[],
  kinds: DeclarationKinds,
): 0 | 1 | 2 | 3 {
  if (edges.length === 0) return 3;
  let tier: 0 | 1 | 2 = 2;
  for (const edge of edges) {
    if (edge.inner.length > 0) return 0;
    if (edge.type === "input") {
      if (edge.durability === undefined) {
        const colon: number = edge.collection.indexOf(":");
        const length: number = Number(edge.collection.slice(0, colon));
        edge.durability = durabilityOf(edge.collection.slice(colon + 1, colon + 1 + length), kinds);
      }
      if (edge.durability < tier) tier = edge.durability;
    } else if (edge.record.durability < tier) {
      tier = edge.record.durability as 0 | 1 | 2;
    }
    if (tier === 0) return 0;
  }
  return tier;
}
