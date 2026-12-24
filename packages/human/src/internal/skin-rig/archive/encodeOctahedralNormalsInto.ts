const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * Encode a flat buffer of unit vertex normals into signed 16-bit octahedral
 * pairs directly into a little-endian buffer with zero per-vertex tuple
 * allocations.
 *
 * Uses a direct `Int16Array` view when the host is little-endian and the write
 * offset is 2-byte aligned, falling back to `DataView.setInt16` otherwise.
 * Implements the octahedral normal mapping of Cigolle et al. (2014), "A Survey
 * of Efficient Representations for Independent Unit Vectors", JCGT 3(2),
 * listing 1. Where the fold of the lower hemisphere brings one axis to zero,
 * and at the four corners of the south pole, opposite signs stand for the same
 * vector. The positive one is stored there, so encode -> decode -> encode is an
 * exact bijection for every quantized normal on the sphere.
 */
export function encodeOctahedralNormalsInto(
  normals: ArrayLike<number | null>,
  view: DataView,
  byteOffset: number,
): number {
  const len: number = normals.length;
  const pairCount: number = Math.floor(len / 3);
  const absoluteOffset: number = view.byteOffset + byteOffset;
  if (IS_LITTLE_ENDIAN && (absoluteOffset & 1) === 0) {
    const out: Int16Array = new Int16Array(
      view.buffer,
      absoluteOffset,
      2 * pairCount,
    );
    let outIdx: number = 0;
    for (let i: number = 0; i < len; i += 3) {
      const x: number = normals[i] as number;
      const y: number = normals[i + 1] as number;
      const z: number = normals[i + 2] as number;
      const sum: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
      let qx: number = 0;
      let qy: number = 0;
      if (sum !== 0) {
        let ox: number = x / sum;
        let oy: number = y / sum;
        if (z < 0) {
          const foldedX: number = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1);
          const foldedY: number = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1);
          ox = foldedX;
          oy = foldedY;
        }
        qx = Math.max(-32767, Math.min(32767, Math.round(ox * 32767)));
        qy = Math.max(-32767, Math.min(32767, Math.round(oy * 32767)));
        if (Math.abs(qx) === 32767 && qy < 0) qy = -qy;
        if (Math.abs(qy) === 32767 && qx < 0) qx = -qx;
        if (qx === 0) qx = 0;
        if (qy === 0) qy = 0;
      }
      out[outIdx++] = qx;
      out[outIdx++] = qy;
    }
    return byteOffset + 4 * pairCount;
  }
  let offset: number = byteOffset;
  for (let i: number = 0; i < len; i += 3, offset += 4) {
    const x: number = normals[i] as number;
    const y: number = normals[i + 1] as number;
    const z: number = normals[i + 2] as number;
    const sum: number = Math.abs(x) + Math.abs(y) + Math.abs(z);
    let qx: number = 0;
    let qy: number = 0;
    if (sum !== 0) {
      let ox: number = x / sum;
      let oy: number = y / sum;
      if (z < 0) {
        const foldedX: number = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1);
        const foldedY: number = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1);
        ox = foldedX;
        oy = foldedY;
      }
      qx = Math.max(-32767, Math.min(32767, Math.round(ox * 32767)));
      qy = Math.max(-32767, Math.min(32767, Math.round(oy * 32767)));
      if (Math.abs(qx) === 32767 && qy < 0) qy = -qy;
      if (Math.abs(qy) === 32767 && qx < 0) qx = -qx;
      if (qx === 0) qx = 0;
      if (qy === 0) qy = 0;
    }
    view.setInt16(offset, qx, true);
    view.setInt16(offset + 2, qy, true);
  }
  return offset;
}
