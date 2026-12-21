import type { IGltfSourceNodeIndex } from "./IGltfSourceNodeIndex";

/** Read the glTF node index for a structured source path, if indexed. */
export function getGltfSourceNode(
  root: IGltfSourceNodeIndex,
  source: readonly string[],
): number | undefined {
  let cursor: IGltfSourceNodeIndex = root;
  for (let i: number = 0; i < source.length; ++i) {
    const next: IGltfSourceNodeIndex | undefined = cursor.children.get(
      source[i]!,
    );
    if (next === undefined) return undefined;
    cursor = next;
  }
  return cursor.node;
}
