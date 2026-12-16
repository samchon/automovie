/** glTF perspective projection in the source's Y-up metre frame. */
export interface IGltfPerspective {
  /**
   * Viewport width divided by height.
   *
   * @exclusiveMinimum 0
   */
  readonly aspectRatio: number;
  /**
   * Full vertical angle in radians.
   *
   * @exclusiveMinimum 0
   */
  readonly yfov: number;
  /**
   * Near plane distance in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly znear: number;
  /**
   * Far plane distance in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly zfar: number;
}
