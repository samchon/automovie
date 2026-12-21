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
    const tri: number = 3 * t;
    const a: number = 3 * corners[tri]!;
    const b: number = 3 * corners[tri + 1]!;
    const c: number = 3 * corners[tri + 2]!;
    const e0x: number = positions[b]! - positions[a]!;
    const e0y: number = positions[b + 1]! - positions[a + 1]!;
    const e0z: number = positions[b + 2]! - positions[a + 2]!;
    const e1x: number = positions[c]! - positions[b]!;
    const e1y: number = positions[c + 1]! - positions[b + 1]!;
    const e1z: number = positions[c + 2]! - positions[b + 2]!;
    const e2x: number = positions[a]! - positions[c]!;
    const e2y: number = positions[a + 1]! - positions[c + 1]!;
    const e2z: number = positions[a + 2]! - positions[c + 2]!;
    const l0: number = Math.hypot(e0x, e0y, e0z);
    const l1: number = Math.hypot(e1x, e1y, e1z);
    const l2: number = Math.hypot(e2x, e2y, e2z);
    lengths[tri] = l0;
    lengths[tri + 1] = l1;
    lengths[tri + 2] = l2;
    const nx: number = e0y * e1z - e0z * e1y;
    const ny: number = e0z * e1x - e0x * e1z;
    const nz: number = e0x * e1y - e0y * e1x;
    const double: number = Math.hypot(nx, ny, nz);
    const longest: number = Math.max(l0, l1, l2);
    // Rounding alone can leave a collinear triangle a normal in any direction.
    if (double <= 1e-9 * longest * longest) continue;
    areas[t] = double / 2;
    faces[tri] = nx / double;
    faces[tri + 1] = ny / double;
    faces[tri + 2] = nz / double;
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
    const mBase: number = 10 * f;
    const fBase: number = 3 * f;
    for (let i: number = offsets[f]!; i < offsets[f + 1]!; ++i) {
      const t: number = triangles[i]!;
      const tArea: number = areas[t]!;
      const tBase: number = 3 * t;
      area[f]! += tArea;
      normals[fBase]! += tArea * faces[tBase]!;
      normals[fBase + 1]! += tArea * faces[tBase + 1]!;
      normals[fBase + 2]! += tArea * faces[tBase + 2]!;
      for (let k: number = 0; k < 3; ++k) {
        const p: number = 3 * corners[tBase + k]!;
        const x: number = positions[p]!;
        const y: number = positions[p + 1]!;
        const z: number = positions[p + 2]!;
        moments[mBase]! += 1;
        moments[mBase + 1]! += x;
        moments[mBase + 2]! += y;
        moments[mBase + 3]! += z;
        moments[mBase + 4]! += x * x;
        moments[mBase + 5]! += x * y;
        moments[mBase + 6]! += x * z;
        moments[mBase + 7]! += y * y;
        moments[mBase + 8]! += y * z;
        moments[mBase + 9]! += z * z;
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
