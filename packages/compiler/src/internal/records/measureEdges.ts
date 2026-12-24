import type { IEdge } from "./IEdge";

/** Bytes of what a record read, by the rule of `measureValue`: 8 for each field, 2 for each character. */
export function measureEdges(edges: readonly IEdge[]): number {
  let bytes: number = 0;
  for (const edge of edges)
    if (edge.type === "record") bytes += 8 * 7 + 2 * edge.version.length;
    else {
      bytes +=
        8 * 9 + 2 * (edge.collection.length +
        (edge.id?.length ??
        0) +
        (edge.digest?.length ??
        0));
      for (const step of edge.path)
        bytes +=
          8 + 2 * (typeof step === "string" ? step.length : typeof step === "number" ? 0 : step.id.length);
    }
  return bytes;
}
