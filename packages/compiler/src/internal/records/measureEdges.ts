import type { IEdge } from "./IEdge";
import type { IReadScope } from "./IReadScope";

/**
 * Bytes of what a record read (including any retained `IReadScope` summary), by the rule
 * of `measureValue`: 8 for each field, 2 for each character.
 * The digest of a value counts without being asked for, because it is made only when it is needed.
 */
export function measureEdges(
  edges: readonly IEdge[],
  scope: IReadScope | null = null,
  lentCount: number = 0,
  owners?: Map<object, number>,
): number {
  let bytes: number = 0;
  for (const edge of edges) {
    if (edge.inner.length && owners && !owners.has(edge.inner)) {
      owners.set(edge.inner, 8 * edge.inner.length);
      for (const root of edge.inner) owners.set(root, root.bytes);
    }
    if (edge.type === "record") bytes += 8 * 7 + 2 * edge.version.length;
    else {
      const digestLength: number = edge.mode === "value"
        ? DIGEST_LENGTH
        : (edge.digest?.length ?? 0);
      bytes +=
        8 * 10 + 2 * (edge.collection.length +
        (edge.id?.length ??
        0) +
        digestLength);
      for (const step of edge.path)
        bytes +=
          8 + 2 * (typeof step === "string" ? step.length : typeof step === "number" ? 0 : step.id.length);
    }
  }
  if (scope !== null) {
    bytes += 8 * 3;
    for (let i: number = 0; i < scope.members.length; ++i) {
      const [collection, id] = scope.members[i]!;
      bytes += 8 * 3 + 2 * (collection.length + id.length);
    }
    for (let i: number = 0; i < scope.collections.length; ++i) {
      const [collection] = scope.collections[i]!;
      bytes += 8 * 2 + 2 * collection.length;
    }
    for (let i: number = 0; i < scope.children.length; ++i) {
      const [, version] = scope.children[i]!;
      bytes += 8 * 4 + 2 * version.length;
    }
  }
  // The forward reference and the reverse parent-to-slot mapping.
  if (lentCount > 0) bytes += 3 * 8 * lentCount;
  return bytes;
}

/** Length of a canonical SHA-256 content digest (`"sha256:"` + 64 lowercase hex digits). */
const DIGEST_LENGTH: number = 71;
