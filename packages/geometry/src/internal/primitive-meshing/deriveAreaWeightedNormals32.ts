/**
 * Derive area-weighted vertex normals using Three.js r187
 * `BufferGeometry.computeVertexNormals()` float32 accumulation order
 * (`(vC - vB) x (vA - vB)`) and float32 normalization, achieving 0-ULP parity
 * across Render in-place rest rewrites, fresh scene preparation, and glTF
 * export without requiring Three `BufferGeometry`.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the normals of a geometry
 * in its order
 */
export function deriveAreaWeightedNormals32(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
  out?: Float32Array,
): Float32Array {
  const length: number = positions.length;
  const normals: Float32Array =
    out !== undefined && out.length === length ? out : new Float32Array(length);
  normals.fill(0);

  if (indices !== null) {
    const indexCount: number = indices.length;
    for (let i: number = 0; i + 2 < indexCount; i += 3) {
      const iA: number = indices[i]! * 3;
      const iB: number = indices[i + 1]! * 3;
      const iC: number = indices[i + 2]! * 3;

      const pAx: number = positions[iA]!;
      const pAy: number = positions[iA + 1]!;
      const pAz: number = positions[iA + 2]!;
      const pBx: number = positions[iB]!;
      const pBy: number = positions[iB + 1]!;
      const pBz: number = positions[iB + 2]!;
      const pCx: number = positions[iC]!;
      const pCy: number = positions[iC + 1]!;
      const pCz: number = positions[iC + 2]!;

      const cbX: number = pCx - pBx;
      const cbY: number = pCy - pBy;
      const cbZ: number = pCz - pBz;
      const abX: number = pAx - pBx;
      const abY: number = pAy - pBy;
      const abZ: number = pAz - pBz;

      const nx: number = cbY * abZ - cbZ * abY;
      const ny: number = cbZ * abX - cbX * abZ;
      const nz: number = cbX * abY - cbY * abX;

      normals[iA] = normals[iA]! + nx;
      normals[iA + 1] = normals[iA + 1]! + ny;
      normals[iA + 2] = normals[iA + 2]! + nz;

      normals[iB] = normals[iB]! + nx;
      normals[iB + 1] = normals[iB + 1]! + ny;
      normals[iB + 2] = normals[iB + 2]! + nz;

      normals[iC] = normals[iC]! + nx;
      normals[iC + 1] = normals[iC + 1]! + ny;
      normals[iC + 2] = normals[iC + 2]! + nz;
    }
  } else {
    for (let i: number = 0; i + 8 < length; i += 9) {
      const pAx: number = positions[i]!;
      const pAy: number = positions[i + 1]!;
      const pAz: number = positions[i + 2]!;
      const pBx: number = positions[i + 3]!;
      const pBy: number = positions[i + 4]!;
      const pBz: number = positions[i + 5]!;
      const pCx: number = positions[i + 6]!;
      const pCy: number = positions[i + 7]!;
      const pCz: number = positions[i + 8]!;

      const cbX: number = pCx - pBx;
      const cbY: number = pCy - pBy;
      const cbZ: number = pCz - pBz;
      const abX: number = pAx - pBx;
      const abY: number = pAy - pBy;
      const abZ: number = pAz - pBz;

      const nx: number = cbY * abZ - cbZ * abY;
      const ny: number = cbZ * abX - cbX * abZ;
      const nz: number = cbX * abY - cbY * abX;

      normals[i] = nx;
      normals[i + 1] = ny;
      normals[i + 2] = nz;
      normals[i + 3] = nx;
      normals[i + 4] = ny;
      normals[i + 5] = nz;
      normals[i + 6] = nx;
      normals[i + 7] = ny;
      normals[i + 8] = nz;
    }
  }

  for (let i: number = 0; i + 2 < length; i += 3) {
    const nx: number = normals[i]!;
    const ny: number = normals[i + 1]!;
    const nz: number = normals[i + 2]!;
    const len: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (len > 0) {
      const inv: number = 1 / len;
      normals[i] = nx * inv;
      normals[i + 1] = ny * inv;
      normals[i + 2] = nz * inv;
    }
  }
  return normals;
}
