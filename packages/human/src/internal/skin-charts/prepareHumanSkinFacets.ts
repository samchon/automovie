import type { IHumanSkinFacets } from "./IHumanSkinFacets";

/**
 * Flood a rest surface into nearly flat facets and measure each one.
 *
 * Chart growth moves a facet as a unit. A facet admits a triangle while its normal
 * stays within {@link DEVIATION} of the facet's first triangle, which also bounds a
 * long gentle bend.
 *
 * @reference [xatlas](https://github.com/jpcy/xatlas): the regions of its planar charts. It
 *   joins neighbours with equal normals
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
    const l0: number = Math.sqrt(e0x * e0x + e0y * e0y + e0z * e0z);
    const l1: number = Math.sqrt(e1x * e1x + e1y * e1y + e1z * e1z);
    const l2: number = Math.sqrt(e2x * e2x + e2y * e2y + e2z * e2z);
    lengths[tri] = l0;
    lengths[tri + 1] = l1;
    lengths[tri + 2] = l2;
    const nx: number = e0y * e1z - e0z * e1y;
    const ny: number = e0z * e1x - e0x * e1z;
    const nz: number = e0x * e1y - e0y * e1x;
    const double: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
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
    const s3: number = 3 * seed;
    const sfx: number = faces[s3]!;
    const sfy: number = faces[s3 + 1]!;
    const sfz: number = faces[s3 + 2]!;
    facet[seed] = id;
    triangles.push(seed);
    for (let i: number = start; i < triangles.length; ++i) {
      const tri3: number = 3 * triangles[i]!;
      for (let k: number = 0; k < 3; ++k) {
        const pair: number = opposite[tri3 + k]!;
        if (pair < 0) continue;
        const t: number = (pair / 3) | 0;
        if (facet[t]! >= 0) continue;
        const t3: number = 3 * t;
        const facing: number =
          faces[t3]! * sfx + faces[t3 + 1]! * sfy + faces[t3 + 2]! * sfz;
        if (1 - facing > DEVIATION) continue;
        facet[t] = id;
        triangles.push(t);
      }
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
    const [nx, ny, nz]: [number, number, number] = [
      normals[fBase]!,
      normals[fBase + 1]!,
      normals[fBase + 2]!,
    ];
    const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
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
  for (let v: number = 0; v < physical.length; ++v) {
    const nextSpan: number = physical[v]! + 1;
    if (nextSpan > span) span = nextSpan;
  }
  const edgeCount: number = corners.length;
  const triCount: number = edgeCount / 3;
  const opposite: Int32Array = new Int32Array(edgeCount).fill(-1);
  // Bucket half-edges by source physical vertex into flat typed arrays so
  // pairing runs cache-locally without a 360k-entry boxed Map.
  const head: Int32Array = new Int32Array(span).fill(-1);
  const next: Int32Array = new Int32Array(edgeCount).fill(-1);
  const dest: Int32Array = new Int32Array(edgeCount).fill(-1);
  const dup: Uint8Array = new Uint8Array(edgeCount);

  for (let t: number = 0, tri: number = 0; t < triCount; ++t, tri += 3) {
    if (areas[t] === 0) continue;
    const p0: number = physical[corners[tri]!]!;
    const p1: number = physical[corners[tri + 1]!]!;
    const p2: number = physical[corners[tri + 2]!]!;
    for (let k: number = 0; k < 3; ++k) {
      const a: number = k === 0 ? p0 : k === 1 ? p1 : p2;
      const b: number = k === 0 ? p1 : k === 1 ? p2 : p0;
      const edge: number = tri + k;
      let existing: number = head[a]!;
      let found: number = -1;
      while (existing >= 0) {
        if (dest[existing] === b) {
          found = existing;
          break;
        }
        existing = next[existing]!;
      }
      if (found >= 0) {
        // Two triangles running one edge the same way leave it non-manifold.
        dup[found] = 1;
      } else {
        dest[edge] = b;
        next[edge] = head[a]!;
        head[a] = edge;
      }
    }
  }
  for (let t: number = 0, tri: number = 0; t < triCount; ++t, tri += 3) {
    if (areas[t] === 0) continue;
    const group: number = groups[t]!;
    const p0: number = physical[corners[tri]!]!;
    const p1: number = physical[corners[tri + 1]!]!;
    const p2: number = physical[corners[tri + 2]!]!;
    for (let k: number = 0; k < 3; ++k) {
      const edge: number = tri + k;
      const b: number = k === 0 ? p1 : k === 1 ? p2 : p0;
      if (dest[edge] !== b || dup[edge] !== 0) continue;
      const a: number = k === 0 ? p0 : k === 1 ? p1 : p2;
      let candidate: number = head[b]!;
      while (candidate >= 0) {
        if (dest[candidate] === a) {
          if (dup[candidate] === 0 && groups[(candidate / 3) | 0] === group)
            opposite[edge] = candidate;
          break;
        }
        candidate = next[candidate]!;
      }
    }
  }
  return opposite;
}
