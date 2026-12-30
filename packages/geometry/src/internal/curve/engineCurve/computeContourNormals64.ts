import { type AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";

// At most 2^32 faces contribute two products each. Leave room for the norm.
// At the other end, the product of two edge ulps must stay normal.
const MAX_EDGE: number = powerOfTwo(493);
const MIN_EDGE: number = powerOfTwo(-459);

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
  let extreme: Map<number, bigint[]> | undefined;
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
    if (
      outsideProductRange(ax) || outsideProductRange(ay) || outsideProductRange(az) ||
      outsideProductRange(bx) || outsideProductRange(by) || outsideProductRange(bz)
    ) {
      // Independent face rescaling would change their weights at a shared vertex.
      extreme ??= new Map<number, bigint[]>();
      const x: bigint = units(v0[0]);
      const y: bigint = units(v0[1]);
      const z: bigint = units(v0[2]);
      const a0: bigint = units(v1[0]) - x;
      const a1: bigint = units(v1[1]) - y;
      const a2: bigint = units(v1[2]) - z;
      const b0: bigint = units(v2[0]) - x;
      const b1: bigint = units(v2[1]) - y;
      const b2: bigint = units(v2[2]) - z;
      const nx: bigint = a1 * b2 - a2 * b1;
      const ny: bigint = a2 * b0 - a0 * b2;
      const nz: bigint = a0 * b1 - a1 * b0;
      for (const vertex of t) {
        const sum: bigint[] | undefined = extreme.get(vertex);
        if (sum === undefined) extreme.set(vertex, [nx, ny, nz]);
        else {
          sum[0] = sum[0]! + nx;
          sum[1] = sum[1]! + ny;
          sum[2] = sum[2]! + nz;
        }
      }
      continue;
    }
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
  if (extreme !== undefined)
    for (const [vertex, sum] of extreme) {
      const offset: number = 3 * vertex;
      let largest: bigint = 0n;
      for (let k: number = 0; k < 3; ++k) {
        // Area vectors share units of 2^-2148 before the final normalization.
        const value: bigint = sum[k]! + (units(sums[offset + k]!) << 1074n);
        sum[k] = value;
        const magnitude: bigint = value < 0n ? -value : value;
        if (magnitude > largest) largest = magnitude;
      }
      for (let k: number = 0; k < 3; ++k) {
        const value: bigint = sum[k]!;
        if (value === 0n) sums[offset + k] = 0;
        else {
          const magnitude: number = roundDyadicQuotient(
            { significand: value < 0n ? -value : value, exponent: 0 },
            { significand: largest, exponent: 0 },
          );
          sums[offset + k] = value < 0n ? -magnitude : magnitude;
        }
      }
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

function outsideProductRange(value: number): boolean {
  const size: number = Math.abs(value);
  return size > MAX_EDGE || (size !== 0 && size < MIN_EDGE);
}

function units(value: number): bigint {
  const { significand, exponent } = decomposeFiniteBinary64(value);
  return significand << BigInt(exponent + 1074);
}
