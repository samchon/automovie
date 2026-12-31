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

  /**
   * Work out how far the slopes of single faces part from the ones that `write` gives.
   *
   * For a linear blend, compare the same rest tangents with two choices of slopes.
   * If joint images relative to the blend's reference point have length at most r metres,
   * the change of each unit tangent has length at most r times the spread. Divide this by
   * the least stretch with the written slopes. Below one, the arcsine of that ratio bounds
   * the turn of the normal. Otherwise the direction is unresolved.
   *
   * @param positions The places of the source vertices, xyz in metres.
   * @returns The greatest sum over the joints of the distance between the slope in one face and the
   *   written one at a corner of that face, in 1/m.
   */
  readonly spread: (positions: ArrayLike<number>) => number;
}
