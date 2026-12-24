/** Trie node indexing values by structured source path. */
export interface IGltfPathIndex<T> {
  children: Map<string, IGltfPathIndex<T>>;
  value?: T;
}
