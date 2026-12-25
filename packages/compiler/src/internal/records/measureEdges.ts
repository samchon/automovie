import type { IEdge } from "./IEdge";

/** Length of a canonical SHA-256 content digest (`"sha256:"` + 64 lowercase hex digits). */
const DIGEST_LENGTH: number = 71;

/** Bytes of what a record read, by the rule of `measureValue`: 8 for each field, 2 for each character. */
export function measureEdges(edges: readonly IEdge[]): number {
  let bytes: number = 0;
  for (const edge of edges)
    if (edge.type === "record") bytes += 8 * 7 + 2 * edge.version.length;
    else {
      const digestLength: number =
        edge.mode === "value" &&
        edge.path.length === 1 &&
        edge.field !== undefined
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
