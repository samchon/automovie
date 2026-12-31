/** Reject incomplete faces and out-of-range ordinals before the signed conversion. */
export function packReductionFaces(indices: ArrayLike<number>, vertexCount: number): Int32Array | null {
  if (!Number.isInteger(vertexCount) || vertexCount > 0x8000_0000 ||
      indices.length === 0 || indices.length % 3 !== 0) return null;
  const packed: Int32Array = indices instanceof Int32Array ? indices : new Int32Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const v: number = indices[i]!;
    if (!Number.isInteger(v) || v < 0 || v >= vertexCount) return null;
    if (packed !== indices) packed[i] = v;
  }
  return packed;
}
