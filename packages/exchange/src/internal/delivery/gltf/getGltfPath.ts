import type { IGltfPathIndex } from "./IGltfPathIndex";

/** Read the value of a structured source path, if indexed. */
export function getGltfPath<T>(
  root: IGltfPathIndex<T>,
  source: readonly string[],
): T | undefined {
  let cursor: IGltfPathIndex<T> = root;
  for (let i: number = 0; i < source.length; ++i) {
    const next: IGltfPathIndex<T> | undefined = cursor.children.get(source[i]!);
    if (next === undefined) return undefined;
    cursor = next;
  }
  return cursor.value;
}
