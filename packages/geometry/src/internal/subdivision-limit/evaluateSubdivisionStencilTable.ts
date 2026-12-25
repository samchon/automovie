import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

/**
 * Evaluate a stencil table's positions and optional area-weighted normals.
 *
 * Positions are one CSR multiply `weights * cagePositions` in the table's
 * order, the one-time sparse stencil policy of Pixar OpenSubdiv
 * `Far::StencilTableFactory::Create`
 * (`opensubdiv/far/stencilTableFactory.cpp`, commit `17530d964d`) and
 * Catmull and Clark (1978). When `outNormals` is supplied, normals follow the
 * area-weighted per-vertex rule of `mesh-building/normalsOf` over the table's quads,
 * normalized without allocation into the caller's buffer. Exact Catmull-Clark
 * tangent-sector normals remain available through
 * `subdivideSurface`/`evaluateSubdivisionLevel`; this table's fast path stores
 * positions only.
 *
 * @reference [OpenSubdiv](https://github.com/PixarAnimationStudios/OpenSubdiv): the
 * sparse stencils
 * @param table Compiled stencil table, only read.
 * @param cagePositions Packed cage XYZ in metres, `3 * cageVertexCount`.
 * @param outPositions Caller buffer for `3 * refinedVertexCount` metres.
 * @param outNormals Optional caller buffer for unit normals, same length.
 * @throws Error when a buffer length differs, an input is non-finite, or a
 *   computed coordinate or normal is non-finite or overflows.
 */
export function evaluateSubdivisionStencilTable(
  table: IAutoMovieSubdivisionStencilTable,
  cagePositions: ArrayLike<number>,
  outPositions: Float64Array | number[],
  outNormals?: Float64Array | number[],
): void {
  if (cagePositions.length !== 3 * table.cageVertexCount)
    throw new Error(
      `subdivision cage positions need ${3 * table.cageVertexCount} numbers, not ${cagePositions.length}`,
    );
  if (outPositions.length !== 3 * table.refinedVertexCount)
    throw new Error(
      `subdivision positions need ${3 * table.refinedVertexCount} numbers, not ${outPositions.length}`,
    );
  if (
    outNormals !== undefined &&
    outNormals.length !== 3 * table.refinedVertexCount
  )
    throw new Error(
      `subdivision normals need ${3 * table.refinedVertexCount} numbers, not ${outNormals.length}`,
    );
  const { offsets, indices, weights } = table;
  const cage: Float64Array =
    cagePositions instanceof Float64Array
      ? cagePositions
      : Float64Array.from(cagePositions);
  const positions: Float64Array | number[] = outPositions;
  for (let i: number = 0; i < table.refinedVertexCount; ++i) {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    const end: number = offsets[i + 1]!;
    for (let k: number = offsets[i]!; k < end; ++k) {
      const j: number = 3 * indices[k]!;
      const w: number = weights[k]!;
      x += w * cage[j]!;
      y += w * cage[j + 1]!;
      z += w * cage[j + 2]!;
    }
    // Own stencil weighted sum can overflow binary64 on large coordinates.
    if (
      Math.abs(x) === Infinity ||
      Math.abs(y) === Infinity ||
      Math.abs(z) === Infinity
    )
      throw new Error("subdivision stencil evaluation must remain finite");
    const at: number = 3 * i;
    positions[at] = x;
    positions[at + 1] = y;
    positions[at + 2] = z;
  }
  if (outNormals === undefined) return;
  const n: Float64Array | number[] = outNormals;
  if (outNormals instanceof Float64Array) outNormals.fill(0);
  else for (let k: number = 0; k < outNormals.length; ++k) outNormals[k] = 0;
  const quads: Int32Array = table.quads;
  const p: Float64Array | number[] = outPositions;
  for (let q: number = 0; q < quads.length; q += 4) {
    const a: number = 3 * quads[q]!;
    const b: number = 3 * quads[q + 1]!;
    const c: number = 3 * quads[q + 2]!;
    const d: number = 3 * quads[q + 3]!;
    const ax: number = p[a]!;
    const ay: number = p[a + 1]!;
    const az: number = p[a + 2]!;
    const bx: number = p[b]! - ax;
    const by: number = p[b + 1]! - ay;
    const bz: number = p[b + 2]! - az;
    const cx: number = p[c]! - ax;
    const cy: number = p[c + 1]! - ay;
    const cz: number = p[c + 2]! - az;
    const dx: number = p[d]! - ax;
    const dy: number = p[d + 1]! - ay;
    const dz: number = p[d + 2]! - az;
    const n1x: number = by * cz - bz * cy;
    const n1y: number = bz * cx - bx * cz;
    const n1z: number = bx * cy - by * cx;
    const n2x: number = cy * dz - cz * dy;
    const n2y: number = cz * dx - cx * dz;
    const n2z: number = cx * dy - cy * dx;
    const shareX: number = n1x + n2x;
    const shareY: number = n1y + n2y;
    const shareZ: number = n1z + n2z;
    n[a] = n[a]! + shareX;
    n[a + 1] = n[a + 1]! + shareY;
    n[a + 2] = n[a + 2]! + shareZ;
    n[b] = n[b]! + n1x;
    n[b + 1] = n[b + 1]! + n1y;
    n[b + 2] = n[b + 2]! + n1z;
    n[c] = n[c]! + shareX;
    n[c + 1] = n[c + 1]! + shareY;
    n[c + 2] = n[c + 2]! + shareZ;
    n[d] = n[d]! + n2x;
    n[d + 1] = n[d + 1]! + n2y;
    n[d + 2] = n[d + 2]! + n2z;
  }
  for (let i: number = 0; i < n.length; i += 3) {
    const x: number = n[i]!;
    const y: number = n[i + 1]!;
    const z: number = n[i + 2]!;
    const square: number = x * x + y * y + z * z;
    // Own normal squared length can overflow binary64 on large faces.
    if (square === Infinity)
      throw new Error("subdivision normal must remain finite");
    const size: number = Math.sqrt(square);
    if (size === 0) {
      n[i] = 0;
      n[i + 1] = 0;
      n[i + 2] = 0;
    } else {
      n[i] = x / size;
      n[i + 1] = y / size;
      n[i + 2] = z / size;
    }
  }
}
