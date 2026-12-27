/** What a file changes in the weights of a skin, vertex by vertex. */
export interface IWeightChanges {
  /** The vertices with a changed weight, ascending. */
  readonly vertices: Int32Array;
  /** Where the entries of each of these vertices begin, and the end of the last. */
  readonly offsets: Int32Array;
  /** Palette slot of the joint of each entry. */
  readonly joints: Uint16Array;
  /** Written weight less the source weight of each entry, never zero. */
  readonly deltas: Float64Array;
  /** The sum of the changes of each vertex, without their signs. */
  readonly totals: Float64Array;
}
