/**
 * The tethers of the particles a step holds.
 */
export interface ISoftBodyTethered {
  root: Int32Array<ArrayBufferLike>;
  project: (
    predicted: Float64Array<ArrayBufferLike>,
    inverseMass: Float64Array<ArrayBufferLike>,
    lambda: Float64Array<ArrayBufferLike>,
  ) => void;
}
