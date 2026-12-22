import type { IAutoMovieSubdivisionStencil } from "@automovie/interface";

/**
 * Smooth and boundary Catmull-Clark limit stencils for a consistently wound
 * quad cage, without authored creases.
 *
 * Interior vertices use `(n^2 V + 4 sum(E) + sum(D)) / (n(n+5))` of the
 * Halstead-Kass-DeRose masks; boundary vertices follow the cubic B-spline
 * `(E0 + 4 V + E1) / 6` rule. `stencilSubdivisionLimit` delegates here for
 * cages without creases.
 */
export function stencilSubdivisionGraphLimit(
  faces: ReadonlyArray<readonly number[]>,
  count: number,
): IAutoMovieSubdivisionStencil {
  const faceCount: number = faces.length;
  const valence: Int32Array = new Int32Array(count);
  for (let f: number = 0; f < faceCount; ++f) {
    const face: readonly number[] = faces[f]!;
    if (face.length !== 4) throw new Error(`fit face ${f} is not a quad`);
    // Every corner is checked before any edge reads its far end.
    for (let k: number = 0; k < 4; ++k) {
      const a: number = face[k]!;
      if (a < 0 || a >= count)
        throw new Error(`fit face ${f} names vertex ${a} out of range`);
      valence[a] = valence[a]! + 1;
    }
  }
  const vStart: Int32Array = new Int32Array(count + 1);
  for (let i: number = 0; i < count; ++i)
    vStart[i + 1] = vStart[i]! + valence[i]!;
  const halfEdgeCount: number = vStart[count]!;
  const outTo: Int32Array = new Int32Array(halfEdgeCount);
  const outDiag: Int32Array = new Int32Array(halfEdgeCount);
  const cursor: Int32Array = vStart.slice(0, count);
  for (let f: number = 0; f < faceCount; ++f) {
    const face: readonly number[] = faces[f]!;
    const v0: number = face[0]!;
    const v1: number = face[1]!;
    const v2: number = face[2]!;
    const v3: number = face[3]!;
    const s0: number = cursor[v0]!;
    cursor[v0] = s0 + 1;
    outTo[s0] = v1;
    outDiag[s0] = v2;
    const s1: number = cursor[v1]!;
    cursor[v1] = s1 + 1;
    outTo[s1] = v2;
    outDiag[s1] = v3;
    const s2: number = cursor[v2]!;
    cursor[v2] = s2 + 1;
    outTo[s2] = v3;
    outDiag[s2] = v0;
    const s3: number = cursor[v3]!;
    cursor[v3] = s3 + 1;
    outTo[s3] = v0;
    outDiag[s3] = v1;
  }

  // Detect unmatched directed half-edges in flat CSR without string keys.
  const bndCount: Int32Array = new Int32Array(count);
  const bnd0: Int32Array = new Int32Array(count);
  const bnd1: Int32Array = new Int32Array(count);
  for (let a: number = 0; a < count; ++a) {
    const aStart: number = vStart[a]!;
    const aEnd: number = vStart[a + 1]!;
    for (let h: number = aStart; h < aEnd; ++h) {
      const b: number = outTo[h]!;
      let duplicate: boolean = false;
      for (let p: number = aStart; p < h; ++p) {
        if (outTo[p] === b) {
          duplicate = true;
          break;
        }
      }
      if (duplicate) continue;
      const bStart: number = vStart[b]!;
      const bEnd: number = vStart[b + 1]!;
      let matched: boolean = false;
      for (let q: number = bStart; q < bEnd; ++q) {
        if (outTo[q] === a) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        const ca: number = bndCount[a]!;
        if (ca === 0) bnd0[a] = b;
        else if (ca === 1) bnd1[a] = b;
        bndCount[a] = ca + 1;
        const cb: number = bndCount[b]!;
        if (cb === 0) bnd0[b] = a;
        else if (cb === 1) bnd1[b] = a;
        bndCount[b] = cb + 1;
      }
    }
  }

  const offsets: Int32Array = new Int32Array(count + 1);
  let totalEntries: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const n: number = valence[i]!;
    if (n === 0) throw new Error(`fit vertex ${i} belongs to no face`);
    const bc: number = bndCount[i]!;
    if (bc === 2) {
      totalEntries += 3;
    } else if (bc === 0) {
      totalEntries += 1 + 2 * n;
    } else {
      throw new Error(`fit vertex ${i} has ${bc} boundary edges`);
    }
    offsets[i + 1] = totalEntries;
  }

  const indices: Int32Array = new Int32Array(totalEntries);
  const weights: Float64Array = new Float64Array(totalEntries);
  let write: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const bc: number = bndCount[i]!;
    if (bc === 2) {
      indices[write] = bnd0[i]!;
      weights[write] = 1 / 6;
      indices[write + 1] = i;
      weights[write + 1] = 4 / 6;
      indices[write + 2] = bnd1[i]!;
      weights[write + 2] = 1 / 6;
      write += 3;
    } else {
      const n: number = valence[i]!;
      const scale: number = 1 / (n * (n + 5));
      const edgeWeight: number = 4 * scale;
      const start: number = vStart[i]!;
      const end: number = vStart[i + 1]!;
      indices[write] = i;
      weights[write] = n * n * scale;
      ++write;
      for (let h: number = start; h < end; ++h) {
        indices[write] = outTo[h]!;
        weights[write] = edgeWeight;
        ++write;
      }
      for (let h: number = start; h < end; ++h) {
        indices[write] = outDiag[h]!;
        weights[write] = scale;
        ++write;
      }
    }
  }
  return {
    count,
    offsets,
    indices,
    weights,
  };
}
