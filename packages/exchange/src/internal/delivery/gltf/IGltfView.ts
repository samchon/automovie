/** A contiguous range in the logical binary buffer. */
export interface IGltfView {
  /** Both containers have one logical buffer. */
  readonly buffer: 0;

  /**
   * Four-byte aligned offset.
   *
   * @minimum 0
   * @multipleOf 4
   */
  readonly byteOffset: number;

  /**
   * Content length excluding inter-view and terminal padding.
   *
   * @exclusiveMinimum 0
   */
  readonly byteLength: number;

  /** ARRAY_BUFFER for attributes, ELEMENT_ARRAY_BUFFER for triangle indices. */
  readonly target?: 34962 | 34963;
}
