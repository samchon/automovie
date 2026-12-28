import type { IAutoMovieMesh } from "@automovie/interface";

import { weldPoints } from "../mesh-topology/weldPoints";

/**
 * Cosine of 30 degrees. A drawn curve turns at most 20 degrees from one flat to the next,
 * so faces that meet more steeply meet in an edge.
 */
const CREASE: number = Math.sqrt(3) / 2;

/**
 * Component tolerance for merging equal vertex normals at one corner (`1e-5` rad ~ 0.00057 deg,
 * over 300x finer than 16-bit normal quantization and 50,000x finer than the 30-degree crease).
 */
const NORMAL_MERGE_TOLERANCE: number = 1e-5;

/**
 * Give the faces on the two sides of an edge their own normals and keep the smooth ones.
 *
 * The normal of a corner is the mean of the faces at its place that lean no further than
 * the crease from its own face. Each counts by its cross product over the squares of its
 * two edges there, which reads a rectangle alike whichever way it is halved. A vertex is
 * copied for each different normal. The surface and its texture coordinates stay.
 *
 * @reference [Max, Weights for Computing Vertex Normals from Facet Normals](https://doi.org/10.1080/10867651.1999.10487501):
 *   the weight of a face at a corner
 */
export function creaseMesh(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const { positions: p, uvs } = mesh;
  const count: number = p.length / 3;
  let indices: ArrayLike<number>;
  if (mesh.indices !== null) {
    indices = mesh.indices;
  } else {
    const seq: Int32Array = new Int32Array(count);
    for (let i: number = 0; i < count; ++i) seq[i] = i;
    indices = seq;
  }
  const idxLen: number = indices.length;
  /** The cross product and its length for each face, and the weight of each corner. */
  const faces: Float64Array = new Float64Array(idxLen);
  const sizes: Float64Array = new Float64Array(idxLen / 3);
  const weights: Float64Array = new Float64Array(idxLen);
  for (let at: number = 0, fi: number = 0; at < idxLen; at += 3, ++fi) {
    const a: number = 3 * indices[at]!;
    const b: number = 3 * indices[at + 1]!;
    const c: number = 3 * indices[at + 2]!;
    const ax: number = p[a]!;
    const ay: number = p[a + 1]!;
    const az: number = p[a + 2]!;
    const bx: number = p[b]!;
    const by: number = p[b + 1]!;
    const bz: number = p[b + 2]!;
    const cx: number = p[c]!;
    const cy: number = p[c + 1]!;
    const cz: number = p[c + 2]!;
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const fx: number = aby * acz - abz * acy;
    const fy: number = abz * acx - abx * acz;
    const fz: number = abx * acy - aby * acx;
    faces[at] = fx;
    faces[at + 1] = fy;
    faces[at + 2] = fz;
    sizes[fi] = Math.sqrt(fx * fx + fy * fy + fz * fz);
    const bcx: number = cx - bx;
    const bcy: number = cy - by;
    const bcz: number = cz - bz;
    const ab: number = abx * abx + aby * aby + abz * abz;
    const bc: number = bcx * bcx + bcy * bcy + bcz * bcz;
    const ca: number = acx * acx + acy * acy + acz * acz;
    weights[at] = 1 / (ab * ca);
    weights[at + 1] = 1 / (ab * bc);
    weights[at + 2] = 1 / (bc * ca);
  }
  // Seams and rims repeat a point, so the corners are gathered by place in a flat CSR table.
  const welded: Int32Array | Uint32Array | readonly number[] = weldPoints(p, 0);
  let maxPlace: number = -1;
  for (let v: number = 0; v < count; ++v) {
    const pl: number = welded[v]!;
    if (pl > maxPlace) maxPlace = pl;
  }
  const placeCount: number = maxPlace + 1;
  const starStart: Int32Array = new Int32Array(placeCount + 1);
  for (let i: number = 0; i < idxLen; ++i)
    ++starStart[welded[indices[i]!]! + 1]!;
  for (let pl: number = 0; pl < placeCount; ++pl)
    starStart[pl + 1] = starStart[pl]! + starStart[pl + 1]!;
  const starCursor: Int32Array = starStart.slice(0, placeCount);
  const starCorners: Int32Array = new Int32Array(idxLen);
  for (let i: number = 0; i < idxLen; ++i) {
    const pl: number = welded[indices[i]!]!;
    const pos: number = starCursor[pl]!;
    starCursor[pl] = pos + 1;
    starCorners[pos] = i;
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const texture: number[] = [];
  const out: number[] = new Array<number>(idxLen);
  const copyHead: Int32Array = new Int32Array(count).fill(-1);
  const copyNext: number[] = [];
  for (let i: number = 0; i < idxLen; ++i) {
    const vertex: number = indices[i]!;
    const own: number = i - (i % 3);
    const ownFx: number = faces[own]!;
    const ownFy: number = faces[own + 1]!;
    const ownFz: number = faces[own + 2]!;
    const ownCrease: number = CREASE * sizes[own / 3]!;
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    const pl: number = welded[vertex]!;
    const starEnd: number = starStart[pl + 1]!;
    for (let s: number = starStart[pl]!; s < starEnd; ++s) {
      const corner: number = starCorners[s]!;
      const other: number = corner - (corner % 3);
      const u: number = faces[other]!;
      const v: number = faces[other + 1]!;
      const w: number = faces[other + 2]!;
      if (
        other !== own &&
        ownFx * u + ownFy * v + ownFz * w < ownCrease * sizes[other / 3]!
      )
        continue;
      const weight: number = weights[corner]!;
      sx += weight * u;
      sy += weight * v;
      sz += weight * w;
    }
    const invLen: number = 1 / Math.sqrt(sx * sx + sy * sy + sz * sz);
    const nx: number = sx * invLen;
    const ny: number = sy * invLen;
    const nz: number = sz * invLen;
    let copy: number = -1;
    for (let id: number = copyHead[vertex]!; id !== -1; id = copyNext[id]!) {
      const o: number = 3 * id;
      if (
        Math.abs(nx - normals[o]!) <= NORMAL_MERGE_TOLERANCE &&
        Math.abs(ny - normals[o + 1]!) <= NORMAL_MERGE_TOLERANCE &&
        Math.abs(nz - normals[o + 2]!) <= NORMAL_MERGE_TOLERANCE
      ) {
        copy = id;
        break;
      }
    }
    if (copy < 0) {
      copy = positions.length / 3;
      copyNext.push(copyHead[vertex]!);
      copyHead[vertex] = copy;
      const v3: number = 3 * vertex;
      positions.push(p[v3]!, p[v3 + 1]!, p[v3 + 2]!);
      normals.push(nx, ny, nz);
      if (uvs) texture.push(uvs[2 * vertex]!, uvs[2 * vertex + 1]!);
    }
    out[i] = copy;
  }
  return { positions, normals, uvs: uvs && texture, indices: out, skin: null };
}
