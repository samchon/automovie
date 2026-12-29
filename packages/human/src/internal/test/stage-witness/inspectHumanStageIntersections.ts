import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Count non-adjacent physical triangle-triangle intersections using a spatial
 * hash grid and exact segment-triangle intersection predicates.
 *
 * Triangles that share any physical vertex are excluded so valid manifold
 * neighbors never trigger false positives.
 */
export function inspectHumanStageIntersections(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  physicalVertexOf: Int32Array,
): {
  readonly count: number;
  readonly first: { readonly a: number; readonly b: number; readonly at: AutoMovieVector3Tuple } | null;
} {
  const triCount: number = Math.floor(indices.length / 3);
  if (triCount < 2) return { count: 0, first: null };

  const boxes: Float64Array = new Float64Array(6 * triCount);
  let sumExtent: number = 0;
  for (let t: number = 0; t < triCount; ++t) {
    const i0: number = 3 * indices[3 * t]!;
    const i1: number = 3 * indices[3 * t + 1]!;
    const i2: number = 3 * indices[3 * t + 2]!;
    const minX: number = Math.min(positions[i0]!, positions[i1]!, positions[i2]!);
    const minY: number = Math.min(positions[i0 + 1]!, positions[i1 + 1]!, positions[i2 + 1]!);
    const minZ: number = Math.min(positions[i0 + 2]!, positions[i1 + 2]!, positions[i2 + 2]!);
    const maxX: number = Math.max(positions[i0]!, positions[i1]!, positions[i2]!);
    const maxY: number = Math.max(positions[i0 + 1]!, positions[i1 + 1]!, positions[i2 + 1]!);
    const maxZ: number = Math.max(positions[i0 + 2]!, positions[i1 + 2]!, positions[i2 + 2]!);
    boxes[6 * t] = minX;
    boxes[6 * t + 1] = minY;
    boxes[6 * t + 2] = minZ;
    boxes[6 * t + 3] = maxX;
    boxes[6 * t + 4] = maxY;
    boxes[6 * t + 5] = maxZ;
    sumExtent += Math.max(maxX - minX, maxY - minY, maxZ - minZ);
  }
  const cellSize: number = Math.max(1e-4, (2 * sumExtent) / triCount);
  const invCell: number = 1 / cellSize;
  const grid: Map<string, number[]> = new Map();
  for (let t: number = 0; t < triCount; ++t) {
    const x0: number = Math.floor(boxes[6 * t]! * invCell);
    const y0: number = Math.floor(boxes[6 * t + 1]! * invCell);
    const z0: number = Math.floor(boxes[6 * t + 2]! * invCell);
    const x1: number = Math.floor(boxes[6 * t + 3]! * invCell);
    const y1: number = Math.floor(boxes[6 * t + 4]! * invCell);
    const z1: number = Math.floor(boxes[6 * t + 5]! * invCell);
    for (let x: number = x0; x <= x1; ++x) {
      for (let y: number = y0; y <= y1; ++y) {
        for (let z: number = z0; z <= z1; ++z) {
          const key: string = `${x},${y},${z}`;
          let bucket: number[] | undefined = grid.get(key);
          if (bucket === undefined) {
            bucket = [];
            grid.set(key, bucket);
          }
          bucket.push(t);
        }
      }
    }
  }

  const tested: Set<string> = new Set();
  let count: number = 0;
  let first: { readonly a: number; readonly b: number; readonly at: AutoMovieVector3Tuple } | null =
    null;

  for (const bucket of grid.values()) {
    for (let i: number = 0; i < bucket.length; ++i) {
      const a: number = bucket[i]!;
      const a0: number = physicalVertexOf[indices[3 * a]!]!;
      const a1: number = physicalVertexOf[indices[3 * a + 1]!]!;
      const a2: number = physicalVertexOf[indices[3 * a + 2]!]!;
      for (let j: number = i + 1; j < bucket.length; ++j) {
        const b: number = bucket[j]!;
        const low: number = a < b ? a : b;
        const high: number = a < b ? b : a;
        if (
          boxes[6 * low + 3]! < boxes[6 * high]! ||
          boxes[6 * high + 3]! < boxes[6 * low]! ||
          boxes[6 * low + 4]! < boxes[6 * high + 1]! ||
          boxes[6 * high + 4]! < boxes[6 * low + 1]! ||
          boxes[6 * low + 5]! < boxes[6 * high + 2]! ||
          boxes[6 * high + 5]! < boxes[6 * low + 2]!
        ) {
          continue;
        }
        const b0: number = physicalVertexOf[indices[3 * b]!]!;
        const b1: number = physicalVertexOf[indices[3 * b + 1]!]!;
        const b2: number = physicalVertexOf[indices[3 * b + 2]!]!;
        if (
          a0 === b0 || a0 === b1 || a0 === b2 ||
          a1 === b0 || a1 === b1 || a1 === b2 ||
          a2 === b0 || a2 === b1 || a2 === b2
        ) {
          continue;
        }
        const pairKey: string = `${low}:${high}`;
        if (tested.has(pairKey)) continue;
        tested.add(pairKey);
        const hit: AutoMovieVector3Tuple | null = intersectTriangles(
          positions,
          indices,
          low,
          high,
        );
        if (hit !== null) {
          ++count;
          if (first === null) first = { a: low, b: high, at: hit };
        }
      }
    }
  }
  return { count, first };
}

function readPt(positions: ArrayLike<number>, vertex: number): AutoMovieVector3Tuple {
  const o: number = 3 * vertex;
  return [positions[o]!, positions[o + 1]!, positions[o + 2]!];
}

function intersectTriangles(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  ta: number,
  tb: number,
): AutoMovieVector3Tuple | null {
  const a0: AutoMovieVector3Tuple = readPt(positions, indices[3 * ta]!);
  const a1: AutoMovieVector3Tuple = readPt(positions, indices[3 * ta + 1]!);
  const a2: AutoMovieVector3Tuple = readPt(positions, indices[3 * ta + 2]!);
  const b0: AutoMovieVector3Tuple = readPt(positions, indices[3 * tb]!);
  const b1: AutoMovieVector3Tuple = readPt(positions, indices[3 * tb + 1]!);
  const b2: AutoMovieVector3Tuple = readPt(positions, indices[3 * tb + 2]!);

  const aEdges: readonly (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = [
    [a0, a1],
    [a1, a2],
    [a2, a0],
  ];
  for (let i: number = 0; i < 3; ++i) {
    const hit: AutoMovieVector3Tuple | null = segmentHitsTriangle(
      aEdges[i]![0],
      aEdges[i]![1],
      b0,
      b1,
      b2,
    );
    if (hit !== null) return hit;
  }
  const bEdges: readonly (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[] = [
    [b0, b1],
    [b1, b2],
    [b2, b0],
  ];
  for (let i: number = 0; i < 3; ++i) {
    const hit: AutoMovieVector3Tuple | null = segmentHitsTriangle(
      bEdges[i]![0],
      bEdges[i]![1],
      a0,
      a1,
      a2,
    );
    if (hit !== null) return hit;
  }
  return null;
}

function segmentHitsTriangle(
  p0: AutoMovieVector3Tuple,
  p1: AutoMovieVector3Tuple,
  v0: AutoMovieVector3Tuple,
  v1: AutoMovieVector3Tuple,
  v2: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple | null {
  const dx: number = p1[0] - p0[0];
  const dy: number = p1[1] - p0[1];
  const dz: number = p1[2] - p0[2];
  const e1x: number = v1[0] - v0[0];
  const e1y: number = v1[1] - v0[1];
  const e1z: number = v1[2] - v0[2];
  const e2x: number = v2[0] - v0[0];
  const e2y: number = v2[1] - v0[1];
  const e2z: number = v2[2] - v0[2];
  const hx: number = dy * e2z - dz * e2y;
  const hy: number = dz * e2x - dx * e2z;
  const hz: number = dx * e2y - dy * e2x;
  const det: number = e1x * hx + e1y * hy + e1z * hz;
  if (Math.abs(det) <= 1e-12) return null;
  const invDet: number = 1 / det;
  const sx: number = p0[0] - v0[0];
  const sy: number = p0[1] - v0[1];
  const sz: number = p0[2] - v0[2];
  const u: number = invDet * (sx * hx + sy * hy + sz * hz);
  if (u < -1e-7 || u > 1 + 1e-7) return null;
  const qx: number = sy * e1z - sz * e1y;
  const qy: number = sz * e1x - sx * e1z;
  const qz: number = sx * e1y - sy * e1x;
  const v: number = invDet * (dx * qx + dy * qy + dz * qz);
  if (v < -1e-7 || u + v > 1 + 1e-7) return null;
  const t: number = invDet * (e2x * qx + e2y * qy + e2z * qz);
  if (t <= 1e-6 || t >= 1 - 1e-6) return null;
  return [p0[0] + t * dx, p0[1] + t * dy, p0[2] + t * dz];
}
