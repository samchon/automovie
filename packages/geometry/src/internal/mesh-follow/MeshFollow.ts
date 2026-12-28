/** Write each bound point, in order, for a posed skin. */
export type MeshFollow = (
  skin: ArrayLike<number>,
  out: Float32Array | Float64Array,
  report?: (face: number) => void,
) => void;
