import type { IEdge } from "./IEdge";

/**
 * Bytes of what a record read, by the rule of `measureValue`: 8 for each field, 2 for each character.
 * The digest of a value counts without being asked for, because it is made only when it is needed.
 */
export function measureEdges(edges: readonly IEdge[]): number {
  let bytes: number = 0;
  for (const edge of edges)
    if (edge.type === "record") bytes += 8 * 7 + 2 * edge.version.length;
    else {
      const digestLength: number = edge.mode === "value"
        ? DIGEST_LENGTH
        : (edge.digest?.length ?? 0);
      bytes +=
        8 * 9 + 2 * (edge.collection.length +
        (edge.id?.length ??
        0) +
        digestLength);
      for (const step of edge.path)
        bytes +=
          8 + 2 * (typeof step === "string" ? step.length : typeof step === "number" ? 0 : step.id.length);
    }
  return bytes;
}

/** Length of a canonical SHA-256 content digest (`"sha256:"` + 64 lowercase hex digits). */
const DIGEST_LENGTH: number = 71;
