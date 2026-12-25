/** glTF orthographic projection in the source's Y-up metre frame. */
export interface IGltfOrthographic {
  /**
   * Half of the picture's width in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly xmag: number;
  /**
   * Half of the picture's height in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly ymag: number;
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
