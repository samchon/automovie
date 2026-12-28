import { type AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";

/**
 * Accumulate contour face area vectors and normalize each vertex once.
 *
 * Opposing areas can cancel; a zero vector stays zero.
 */
export function computeContourNormals64(
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangles: readonly (readonly [number, number, number])[],
): number[] {
  const vertexCount: number = vertices.length;
  const sums: Float64Array = new Float64Array(vertexCount * 3);
  for (let ti: number = 0; ti < triangles.length; ++ti) {
    const t = triangles[ti]!;
    const i0: number = t[0];
    const i1: number = t[1];
    const i2: number = t[2];
    const v0: Readonly<AutoMovieVector3Tuple> = vertices[i0]!;
    const v1: Readonly<AutoMovieVector3Tuple> = vertices[i1]!;
    const v2: Readonly<AutoMovieVector3Tuple> = vertices[i2]!;
    const ax: number = v1[0] - v0[0];
    const ay: number = v1[1] - v0[1];
    const az: number = v1[2] - v0[2];
    const bx: number = v2[0] - v0[0];
    const by: number = v2[1] - v0[1];
    const bz: number = v2[2] - v0[2];
    const nx: number = ay * bz - az * by;
    const ny: number = az * bx - ax * bz;
    const nz: number = ax * by - ay * bx;
    const o0: number = i0 * 3;
    sums[o0] = sums[o0]! + nx;
    sums[o0 + 1] = sums[o0 + 1]! + ny;
    sums[o0 + 2] = sums[o0 + 2]! + nz;
    const o1: number = i1 * 3;
    sums[o1] = sums[o1]! + nx;
    sums[o1 + 1] = sums[o1 + 1]! + ny;
    sums[o1 + 2] = sums[o1 + 2]! + nz;
    const o2: number = i2 * 3;
    sums[o2] = sums[o2]! + nx;
    sums[o2 + 1] = sums[o2 + 1]! + ny;
    sums[o2 + 2] = sums[o2 + 2]! + nz;
  }
  const normals: number[] = new Array<number>(vertexCount * 3);
  for (let i: number = 0; i < vertexCount; ++i) {
    const o: number = i * 3;
    const nx: number = sums[o]!;
    const ny: number = sums[o + 1]!;
    const nz: number = sums[o + 2]!;
    const length: number = hypotBinary64(nx, ny, nz);
    if (length > 0) {
      normals[o] = nx / length;
      normals[o + 1] = ny / length;
      normals[o + 2] = nz / length;
    } else {
      normals[o] = 0;
      normals[o + 1] = 0;
      normals[o + 2] = 0;
    }
  }
  return normals;
}
