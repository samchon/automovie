import { findOpenVertices } from "./findOpenVertices";

/**
 * Build a vertex lock mask merging open/non-manifold boundaries, attribute/material
 * seams between distinct face groups, and explicit caller-locked vertices.
 */
export function collectLockedVertices(
  vertexCount: number,
  indices: ArrayLike<number>,
  faceGroups?: ArrayLike<number>,
  lockedVertices?: Iterable<number>,
): { readonly locked: Uint8Array; readonly lockedCount: number } {
  const faces: Int32Array = Int32Array.from(indices);
  const locked: Uint8Array = findOpenVertices(faces, vertexCount);

  if (faceGroups && faceGroups.length > 0) {
    const seenGroup: Int32Array = new Int32Array(vertexCount).fill(-1);
    const faceCount: number = Math.floor(faces.length / 3);
    for (let f: number = 0; f < faceCount; ++f) {
      const group: number = faceGroups[f] ?? 0;
      const f3: number = 3 * f;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = faces[f3 + k]!;
        if (v < 0 || v >= vertexCount) continue;
        const prev: number = seenGroup[v]!;
        if (prev < 0) seenGroup[v] = group;
        else if (prev !== group) locked[v] = 1;
      }
    }
  }

  if (lockedVertices) {
    for (const v of lockedVertices) {
      if (Number.isInteger(v) && v >= 0 && v < vertexCount) locked[v] = 1;
    }
  }

  let lockedCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    if (locked[v]) ++lockedCount;
  }
  return { locked, lockedCount };
}
