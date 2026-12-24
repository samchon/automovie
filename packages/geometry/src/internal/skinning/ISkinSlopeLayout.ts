/** Where the slopes of a skin's weights lie, which the mesh gives whatever its shape. */
export interface ISkinSlopeLayout {
  /** The first entry of each source vertex and their number, two for each vertex. */
  readonly ranges: Float32Array;

  /** The joint of each entry, by its number in the skin's palette. */
  readonly joints: Int32Array;

  /**
   * Work out the slopes for one shape at rest.
   *
   * @param positions The places of the source vertices, xyz in metres.
   * @param values Receives four numbers for each entry: the slope of the weight in
   *   1/m, xyz, and the joint.
   */
  readonly write: (positions: ArrayLike<number>, values: Float32Array) => void;
}
