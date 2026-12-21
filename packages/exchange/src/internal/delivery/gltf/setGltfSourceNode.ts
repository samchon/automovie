import type { IGltfSourceNodeIndex } from "./IGltfSourceNodeIndex";

/** Record the glTF node index for a structured source path. */
export function setGltfSourceNode(
  root: IGltfSourceNodeIndex,
  source: readonly string[],
  node: number,
): void {
  let cursor: IGltfSourceNodeIndex = root;
  for (let i: number = 0; i < source.length; ++i) {
    const segment: string = source[i]!;
    let next: IGltfSourceNodeIndex | undefined = cursor.children.get(segment);
    if (next === undefined) {
      next = { children: new Map() };
      cursor.children.set(segment, next);
    }
    cursor = next;
  }
  cursor.node = node;
}
