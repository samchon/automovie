import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { IAngleWeightedVertexNormalsInput } from "./IAngleWeightedVertexNormalsInput";
import type { IAngleWeightedVertexNormalsResult } from "./IAngleWeightedVertexNormalsResult";

/**
 * Compute Mitsuba-aligned angle-weighted unit vertex normals using the
 * chord-arcsin corner angle formula `2 * asin(min(1, 0.5 * ||u_a - u_b||))`,
 * avoiding `acos` cancellation near 0 and pi on acute or sliver triangles.
 *
 * A triangle with an edge of no length has no corner angles, and one whose unit
 * edges span no more than their rounding has no plane; neither adds a normal. A
 * vertex whose faces cancel to the rounding of their summed angles has none.
 *
 * Ported to binary64 from `google/GNM` (`786bc242b0c3`, Apache-2.0,
 * `gnm/prediction/fitter/math.py:205-261`).
 *
 * @reference [GNM](https://github.com/google/GNM): the normals weighted by angle
 */
export function computeAngleWeightedVertexNormals(
  input: IAngleWeightedVertexNormalsInput,
): IAngleWeightedVertexNormalsResult {
  const { vertices, triangles, outNormals } = input;
  const vertexCount: number = (vertices.length / 3) | 0;
  const faceCount: number = (triangles.length / 3) | 0;
  const needed: number = 3 * vertexCount;
  const normals: Float64Array =
    outNormals !== undefined && outNormals.length >= needed
      ? outNormals
      : new Float64Array(needed);
  normals.fill(0, 0, needed);
  const angles: Float64Array = new Float64Array(vertexCount);
  // Each unit edge component costs a difference, a square root, a quotient and
  // a product, and each component of their cross product three operations more.
  const flat: number = roundingBound(8, 1);

  for (let t: number = 0; t < faceCount; ++t) {
    const f: number = 3 * t;
    const i0: number = triangles[f]!;
    const i1: number = triangles[f + 1]!;
    const i2: number = triangles[f + 2]!;
    const o0: number = 3 * i0;
    const o1: number = 3 * i1;
    const o2: number = 3 * i2;

    const v0x: number = vertices[o0]!;
    const v0y: number = vertices[o0 + 1]!;
    const v0z: number = vertices[o0 + 2]!;
    const v1x: number = vertices[o1]!;
    const v1y: number = vertices[o1 + 1]!;
    const v1z: number = vertices[o1 + 2]!;
    const v2x: number = vertices[o2]!;
    const v2y: number = vertices[o2 + 1]!;
    const v2z: number = vertices[o2 + 2]!;

    const e01x: number = v1x - v0x;
    const e01y: number = v1y - v0y;
    const e01z: number = v1z - v0z;
    const sq01: number = e01x * e01x + e01y * e01y + e01z * e01z;

    const e02x: number = v2x - v0x;
    const e02y: number = v2y - v0y;
    const e02z: number = v2z - v0z;
    const sq02: number = e02x * e02x + e02y * e02y + e02z * e02z;

    const e12x: number = v2x - v1x;
    const e12y: number = v2y - v1y;
    const e12z: number = v2z - v1z;
    const sq12: number = e12x * e12x + e12y * e12y + e12z * e12z;

    if (sq01 === 0 || sq02 === 0 || sq12 === 0) continue;

    const inv01: number = 1 / Math.sqrt(sq01);
    const u01x: number = e01x * inv01;
    const u01y: number = e01y * inv01;
    const u01z: number = e01z * inv01;

    const inv02: number = 1 / Math.sqrt(sq02);
    const u02x: number = e02x * inv02;
    const u02y: number = e02y * inv02;
    const u02z: number = e02z * inv02;

    const inv12: number = 1 / Math.sqrt(sq12);
    const u12x: number = e12x * inv12;
    const u12y: number = e12y * inv12;
    const u12z: number = e12z * inv12;

    // Cross unit edges for scale-invariant unit face normal on sub-mm meshes.
    const nx: number = u01y * u02z - u01z * u02y;
    const ny: number = u01z * u02x - u01x * u02z;
    const nz: number = u01x * u02y - u01y * u02x;
    const nSq: number = nx * nx + ny * ny + nz * nz;
    if (nSq <= flat * flat) continue;
    const invN: number = 1 / Math.sqrt(nSq);
    const fnx: number = nx * invN;
    const fny: number = ny * invN;
    const fnz: number = nz * invN;

    // Corner 0: angle between u01 and u02.
    const c0: number = hypotBinary64(u01x - u02x, u01y - u02y, u01z - u02z);
    const a0: number = 2 * asinBinary64(Math.min(1, 0.5 * c0));

    // Corner 1: angle between -u01 and u12.
    const c1: number = hypotBinary64(-u01x - u12x, -u01y - u12y, -u01z - u12z);
    const a1: number = 2 * asinBinary64(Math.min(1, 0.5 * c1));

    // Corner 2: angle between -u02 and -u12.
    const c2: number = hypotBinary64(-u02x + u12x, -u02y + u12y, -u02z + u12z);
    const a2: number = 2 * asinBinary64(Math.min(1, 0.5 * c2));

    angles[i0]! += a0;
    angles[i1]! += a1;
    angles[i2]! += a2;
    normals[o0] = normals[o0]! + a0 * fnx;
    normals[o0 + 1] = normals[o0 + 1]! + a0 * fny;
    normals[o0 + 2] = normals[o0 + 2]! + a0 * fnz;

    normals[o1] = normals[o1]! + a1 * fnx;
    normals[o1 + 1] = normals[o1 + 1]! + a1 * fny;
    normals[o1 + 2] = normals[o1 + 2]! + a1 * fnz;

    normals[o2] = normals[o2]! + a2 * fnx;
    normals[o2 + 1] = normals[o2 + 1]! + a2 * fny;
    normals[o2 + 2] = normals[o2 + 2]! + a2 * fnz;
  }

  let degenerateVertexCount: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const o: number = 3 * v;
    const x: number = normals[o]!;
    const y: number = normals[o + 1]!;
    const z: number = normals[o + 2]!;
    const len: number = hypotBinary64(x, y, z);
    if (len > flat * angles[v]!) {
      const inv: number = 1 / len;
      normals[o] = x * inv;
      normals[o + 1] = y * inv;
      normals[o + 2] = z * inv;
    } else {
      normals[o] = 0;
      normals[o + 1] = 0;
      normals[o + 2] = 0;
      ++degenerateVertexCount;
    }
  }

  return { normals, degenerateVertexCount };
}
