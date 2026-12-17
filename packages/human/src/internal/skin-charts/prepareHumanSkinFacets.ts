import type { IHumanSkinFacets } from "./IHumanSkinFacets";

/**
 * Flood a rest surface into nearly flat facets and measure each one.
 *
 * Follows `PlanarCharts::compute` of xatlas (`xatlas.cpp`, MIT License,
 * Copyright (c) 2018-2020 Jonathan Young), whose planar regions chart growth
 * moves as units. The original joins neighbours with equal normals. A facet
 * instead admits a triangle while its normal stays within {@link DEVIATION} of
 * the facet's first triangle, which also bounds a long gentle bend.
 *
 * @param positions Flat rest positions, metres.
 * @param corners Triangle vertex indices, three per triangle.
 * @param physical Dense physical identity per vertex.
 * @param groups Group per triangle. A facet never spans two groups.
 */
export function prepareHumanSkinFacets(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
  groups: ArrayLike<number>,
): IHumanSkinFacets {
  const size: number = corners.length / 3;
  const faces: Float64Array = new Float64Array(3 * size);
  const areas: Float64Array = new Float64Array(size);
  const lengths: Float64Array = new Float64Array(3 * size);
  for (let t: number = 0; t < size; ++t) {
    const edges: [number, number, number][] = [0, 1, 2].map(
      (k: number): [number, number, number] => {
        const a: number = 3 * corners[3 * t + k]!;
        const b: number = 3 * corners[3 * t + ((k + 1) % 3)]!;
        return [
          positions[b]! - positions[a]!,
          positions[b + 1]! - positions[a + 1]!,
          positions[b + 2]! - positions[a + 2]!,
        ];
      },
    );
    edges.forEach((edge: [number, number, number], k: number): void => {
      lengths[3 * t + k] = Math.hypot(edge[0], edge[1], edge[2]);
    });
    const [u, v]: [number, number, number][] = [edges[0]!, edges[1]!];
    const n: [number, number, number] = [
      u![1] * v![2] - u![2] * v![1],
      u![2] * v![0] - u![0] * v![2],
      u![0] * v![1] - u![1] * v![0],
    ];
    const double: number = Math.hypot(n[0], n[1], n[2]);
    const longest: number = Math.max(
      lengths[3 * t]!,
      lengths[3 * t + 1]!,
      lengths[3 * t + 2]!,
    );
    // Rounding alone can leave a collinear triangle a normal in any direction.
    if (!(double > 1e-9 * longest * longest)) continue;
    areas[t] = double / 2;
    for (let k: number = 0; k < 3; ++k) faces[3 * t + k] = n[k]! / double;
  }

  const opposite: Int32Array = pairEdges(corners, physical, groups, areas);
  const facet: Int32Array = new Int32Array(size).fill(-1);
  const triangles: number[] = [];
  const offsets: number[] = [0];
  for (let seed: number = 0; seed < size; ++seed) {
    if (facet[seed]! >= 0 || areas[seed] === 0) continue;
    const id: number = offsets.length - 1;
    const start: number = triangles.length;
    facet[seed] = id;
    triangles.push(seed);
    for (let i: number = start; i < triangles.length; ++i)
      for (let k: number = 0; k < 3; ++k) {
        const pair: number = opposite[3 * triangles[i]! + k]!;
        if (pair < 0) continue;
        const t: number = (pair / 3) | 0;
        if (facet[t]! >= 0) continue;
        const facing: number = faces[3 * t]! * faces[3 * seed]! +
          faces[3 * t +
            1]! * faces[3 * seed +
            1]! + faces[3 * t +
            2]! * faces[3 * seed +
            2]!;
        if (1 - facing > DEVIATION) continue;
        facet[t] = id;
        triangles.push(t);
      }
    offsets.push(triangles.length);
  }

  const count: number = offsets.length - 1;
  const area: Float64Array = new Float64Array(count);
  const normals: Float64Array = new Float64Array(3 * count);
  const centroids: Float64Array = new Float64Array(3 * count);
  const moments: Float64Array = new Float64Array(10 * count);
  for (let f: number = 0; f < count; ++f) {
    for (let i: number = offsets[f]!; i < offsets[f + 1]!; ++i) {
      const t: number = triangles[i]!;
      area[f]! += areas[t]!;
      for (let k: number = 0; k < 3; ++k) {
        normals[3 * f + k]! += areas[t]! * faces[3 * t + k]!;
        const p: number = 3 * corners[3 * t + k]!;
        const [x, y, z]: [number, number, number] = [
          positions[p]!,
          positions[p + 1]!,
          positions[p + 2]!,
        ];
        [1, x, y, z, x * x, x * y, x * z, y * y, y * z, z * z].forEach(
          (value: number, m: number): void => {
            moments[10 * f + m]! += value;
          },
        );
      }
    }
    const length: number = Math.hypot(
      normals[3 * f]!,
      normals[3 * f + 1]!,
      normals[3 * f + 2]!,
    );
    for (let k: number = 0; k < 3; ++k) {
      normals[3 * f + k]! /= length;
      centroids[3 * f + k] = moments[10 * f + 1 + k]! / moments[10 * f]!;
    }
  }
  return {
    count,
    facet,
    offsets: Int32Array.from(offsets),
    triangles: Int32Array.from(triangles),
    area,
    normals,
    centroids,
    moments,
    faces,
    opposite,
    lengths,
  };
}

/**
 * Largest `1 - cos` between a facet's triangle and its first triangle. Twice
 * this, the deviation's weight in the growth cost, equals the cost's smallest
 * weight, 0.01, so reading a facet's mean normal for its triangles shifts the
 * cost by no more than its least term.
 */
const DEVIATION: number = 0.005;

function pairEdges(
  corners: ArrayLike<number>,
  physical: ArrayLike<number>,
  groups: ArrayLike<number>,
  areas: Float64Array,
): Int32Array {
  let span: number = 0;
  for (let v: number = 0; v < physical.length; ++v)
    span = Math.max(span, physical[v]! + 1);
  const opposite: Int32Array = new Int32Array(corners.length).fill(-1);
  const directed: Map<number, number> = new Map();

  function key(edge: number, flip: boolean): number {
    const t: number = (edge / 3) | 0;
    const a: number = physical[corners[edge]!]!;
    const b: number = physical[corners[3 * t + ((edge + 1) % 3)]!]!;
    return flip ? b * span + a : a * span + b;
  }

  for (let edge: number = 0; edge < corners.length; ++edge) {
    if (areas[(edge / 3) | 0] === 0) continue;
    // Two triangles running one edge the same way leave it non-manifold.
    const at: number = key(edge, false);
    directed.set(at, directed.has(at) ? -1 : edge);
  }
  for (let edge: number = 0; edge < corners.length; ++edge) {
    const t: number = (edge / 3) | 0;
    if (areas[t] === 0 || directed.get(key(edge, false)) !== edge) continue;
    const pair: number = directed.get(key(edge, true)) ?? -1;
    if (pair >= 0 && groups[(pair /
      3) |
      0] === groups[t])
      opposite[edge] = pair;
  }
  return opposite;
}
