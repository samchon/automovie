/** Joint order is shared between inverse binds and all influence banks. */
export interface IGltfSkin {
  /**
   * Common ancestor of all joints in this placement.
   *
   * @minimum 0
   */
  readonly skeleton: number;

  /**
   * Destination node indices in palette order.
   *
   * @minItems 1
   */
  readonly joints: number[];

  /**
   * Index of the column-major MAT4 accessor.
   *
   * @minimum 0
   */
  readonly inverseBindMatrices: number;
}
