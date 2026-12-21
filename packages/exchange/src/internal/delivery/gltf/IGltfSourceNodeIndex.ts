/** Trie node indexing exported glTF node IDs by structured source path. */
export interface IGltfSourceNodeIndex {
  children: Map<string, IGltfSourceNodeIndex>;
  node?: number;
}
