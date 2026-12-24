import type { IGltfPathIndex } from "./IGltfPathIndex";

/** Record the value of a structured source path, replacing an earlier one. */
export function setGltfPath<T>(
  root: IGltfPathIndex<T>,
  source: readonly string[],
  value: T,
): void {
  let cursor: IGltfPathIndex<T> = root;
  for (let i: number = 0; i < source.length; ++i) {
    const segment: string = source[i]!;
    let next: IGltfPathIndex<T> | undefined = cursor.children.get(segment);
    if (next === undefined) {
      next = { children: new Map() };
      cursor.children.set(segment, next);
    }
    cursor = next;
  }
  cursor.value = value;
}
