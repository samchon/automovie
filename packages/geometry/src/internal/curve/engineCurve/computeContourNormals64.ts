import { type AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { decomposeFiniteBinary64 } from "../../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { roundingBound } from "../../scalar-arithmetic/roundingBound";

// At most 2^32 faces contribute two products each. Leave room for the norm.
// At the other end, the product of two edge ulps must stay normal.
const MAX_EDGE: number = powerOfTwo(493);
const MIN_EDGE: number = powerOfTwo(-459);

/** Largest rounding of a direction, half a unit of the binary32 normals that a mesh exports. */
const DIRECTION: number = powerOfTwo(-24);

/**
 * Accumulate contour face area vectors and normalize each vertex once.
 *
 * A vertex whose area vectors nearly cancel, or meet an edge outside the range of plain
 * products, is summed exactly. Its normal is zero only when the exact sum is zero.
 */
export function computeContourNormals64(
  vertices: readonly Readonly<AutoMovieVector3Tuple>[],
  triangles: readonly (readonly [number, number, number])[],
): number[] {
  const vertexCount: number = vertices.length;
  const points: Float64Array = new Float64Array(vertexCount * 3);
  for (let i: number = 0; i < vertexCount; ++i) {
    const point: Readonly<AutoMovieVector3Tuple> = vertices[i]!;
    points[3 * i] = point[0];
    points[3 * i + 1] = point[1];
    points[3 * i + 2] = point[2];
  }
  const sums: Float64Array = new Float64Array(vertexCount * 3);
  // Faces at each vertex and the sum of their products of largest edge components.
  const faces: Uint32Array = new Uint32Array(vertexCount);
  const sizes: Float64Array = new Float64Array(vertexCount);
  const exact: Map<number, [bigint, bigint, bigint]> = new Map();
  for (let ti: number = 0; ti < triangles.length; ++ti) {
    const t: readonly [number, number, number] = triangles[ti]!;
    const o0: number = 3 * t[0];
    const o1: number = 3 * t[1];
    const o2: number = 3 * t[2];
    const x: number = points[o0]!;
    const y: number = points[o0 + 1]!;
    const z: number = points[o0 + 2]!;
    const ax: number = points[o1]! - x;
    const ay: number = points[o1 + 1]! - y;
    const az: number = points[o1 + 2]! - z;
    const bx: number = points[o2]! - x;
    const by: number = points[o2 + 1]! - y;
    const bz: number = points[o2 + 2]! - z;
    if (
      outsideProductRange(ax) || outsideProductRange(ay) || outsideProductRange(az) ||
      outsideProductRange(bx) || outsideProductRange(by) || outsideProductRange(bz)
    ) {
      for (let k: number = 0; k < 3; ++k) exact.set(t[k]!, [0n, 0n, 0n]);
      continue;
    }
    const nx: number = ay * bz - az * by;
    const ny: number = az * bx - ax * bz;
    const nz: number = ax * by - ay * bx;
    const size: number =
      Math.max(Math.abs(ax), Math.abs(ay), Math.abs(az)) *
      Math.max(Math.abs(bx), Math.abs(by), Math.abs(bz));
    for (let k: number = 0; k < 3; ++k) {
      const vertex: number = t[k]!;
      const o: number = 3 * vertex;
      sums[o] = sums[o]! + nx;
      sums[o + 1] = sums[o + 1]! + ny;
      sums[o + 2] = sums[o + 2]! + nz;
      faces[vertex] = faces[vertex]! + 1;
      sizes[vertex] = sizes[vertex]! + size;
    }
  }
  const normals: number[] = new Array<number>(vertexCount * 3).fill(0);
  for (let i: number = 0; i < vertexCount; ++i) {
    if (exact.has(i)) continue;
    // A component rounds by 8 half units of its size, and each addition by 2 of
    // the sum. Three components double that at most.
    const rounding: number = roundingBound(16 + 4 * faces[i]!, sizes[i]!);
    if (rounding === 0) continue;
    const o: number = 3 * i;
    const x: number = sums[o]!;
    const y: number = sums[o + 1]!;
    const z: number = sums[o + 2]!;
    const length: number = hypotBinary64(x, y, z);
    if (length * DIRECTION <= rounding) {
      exact.set(i, [0n, 0n, 0n]);
      continue;
    }
    normals[o] = x / length;
    normals[o + 1] = y / length;
    normals[o + 2] = z / length;
  }
  if (exact.size > 0) sumExactly(points, triangles, exact, normals);
  return normals;
}

/** Sum the area vectors of the stated vertices in whole units and write their normals. */
function sumExactly(
  points: Float64Array,
  triangles: readonly (readonly [number, number, number])[],
  sums: Map<number, [bigint, bigint, bigint]>,
  normals: number[],
): void {
  for (let ti: number = 0; ti < triangles.length; ++ti) {
    const t: readonly [number, number, number] = triangles[ti]!;
    if (!sums.has(t[0]) && !sums.has(t[1]) && !sums.has(t[2])) continue;
    const o0: number = 3 * t[0];
    const o1: number = 3 * t[1];
    const o2: number = 3 * t[2];
    const x: bigint = units(points[o0]!);
    const y: bigint = units(points[o0 + 1]!);
    const z: bigint = units(points[o0 + 2]!);
    const ax: bigint = units(points[o1]!) - x;
    const ay: bigint = units(points[o1 + 1]!) - y;
    const az: bigint = units(points[o1 + 2]!) - z;
    const bx: bigint = units(points[o2]!) - x;
    const by: bigint = units(points[o2 + 1]!) - y;
    const bz: bigint = units(points[o2 + 2]!) - z;
    const nx: bigint = ay * bz - az * by;
    const ny: bigint = az * bx - ax * bz;
    const nz: bigint = ax * by - ay * bx;
    for (let k: number = 0; k < 3; ++k) {
      const sum: [bigint, bigint, bigint] | undefined = sums.get(t[k]!);
      if (sum === undefined) continue;
      sum[0] += nx;
      sum[1] += ny;
      sum[2] += nz;
    }
  }
  for (const [vertex, sum] of sums) {
    let largest: bigint = 0n;
    for (const value of sum) {
      const magnitude: bigint = value < 0n ? -value : value;
      if (magnitude > largest) largest = magnitude;
    }
    if (largest === 0n) continue;
    const x: number = share(sum[0], largest);
    const y: number = share(sum[1], largest);
    const z: number = share(sum[2], largest);
    const length: number = hypotBinary64(x, y, z);
    normals[3 * vertex] = x / length;
    normals[3 * vertex + 1] = y / length;
    normals[3 * vertex + 2] = z / length;
  }
}

/** Quotient of two whole numbers rounded once, the second positive. */
function share(value: bigint, largest: bigint): number {
  const magnitude: number = roundDyadicQuotient(
    { significand: value < 0n ? -value : value, exponent: 0 },
    { significand: largest, exponent: 0 },
  );
  return value < 0n ? -magnitude : magnitude;
}

function outsideProductRange(value: number): boolean {
  const size: number = Math.abs(value);
  return size > MAX_EDGE || (size !== 0 && size < MIN_EDGE);
}

/** A coordinate in whole units of 2^-1074. */
function units(value: number): bigint {
  const { significand, exponent } = decomposeFiniteBinary64(value);
  return significand << BigInt(exponent + 1074);
}
