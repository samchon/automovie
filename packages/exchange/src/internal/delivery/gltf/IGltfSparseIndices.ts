/** Width is selected by the greatest supported vertex index. */
export interface IGltfSparseIndices {
  /**
   * Dedicated view without an attribute or element binding target.
   *
   * @minimum 0
   */
  readonly bufferView: number;

  /** Unsigned byte, short or int. */
  readonly componentType: 5121 | 5123 | 5125;
}
