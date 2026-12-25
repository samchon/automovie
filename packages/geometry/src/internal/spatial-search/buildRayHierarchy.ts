import type { IRayHierarchy } from "./IRayHierarchy";
import { partitionMeshOrdinals } from "./partitionMeshOrdinals";

const SAH_BUCKETS: number = 12;
const SAH_SPLITS: number = SAH_BUCKETS - 1;
const MAX_LEAF_SIZE: number = 4;
const THIRD_MAX_VALUE: number = Number.MAX_VALUE / 3;

/**
 * Build a 12-bucket binned Surface Area Heuristic (SAH) BVH hierarchy and the
 * per-triangle corner table of a mesh.
 *
 * Bins primitives across 12 uniform centroid buckets along the widest centroid
 * axis, evaluates the 11 candidate split planes via forward and backward
 * prefix/suffix surface-area sweeps in O(N) without sorting, and breaks ties
 * deterministically by `axis -> bucket -> ordinal`. Box extents are normalized by the parent node's largest half-extent so SAH areas stay
 * overflow-free across the full binary64 range. Falls back to median
 * partitioning when extreme centroid outliers collapse every primitive into one
 * bucket.
 *
 * @reference [pbrt-v4](https://github.com/mmp/pbrt-v4): the division by the surface
 * area heuristic, `src/pbrt/cpu/aggregates.cpp:270-355` at 20e41fd837 (Apache-2.0)
 * @param positions Flat XYZ vertex coordinates.
 * @param indices Three vertex indices per triangle.
 * @param linear Keep all faces in one leaf for a single ray.
 * @returns The hierarchy in traversal order.
 */
export function buildRayHierarchy(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  linear: boolean = false,
): IRayHierarchy {
  const count: number = indices.length / 3;
  // Triangle corners, flat: a, b, c for each triangle.
  const corner: Float64Array = new Float64Array(9 * count);
  const order: Int32Array = new Int32Array(count);
  for (let t: number = 0; t < count; ++t) {
    order[t] = t;
    const ti: number = 3 * t;
    const p0: number = 3 * indices[ti]!;
    const p1: number = 3 * indices[ti + 1]!;
    const p2: number = 3 * indices[ti + 2]!;
    const dst: number = 9 * t;
    corner[dst] = positions[p0]!;
    corner[dst + 1] = positions[p0 + 1]!;
    corner[dst + 2] = positions[p0 + 2]!;
    corner[dst + 3] = positions[p1]!;
    corner[dst + 4] = positions[p1 + 1]!;
    corner[dst + 5] = positions[p1 + 2]!;
    corner[dst + 6] = positions[p2]!;
    corner[dst + 7] = positions[p2 + 1]!;
    corner[dst + 8] = positions[p2 + 2]!;
  }
  if (linear && count > 0) {
    // No centroids, partitioning or second corner array for one-shot picks.
    const box: Float64Array = Float64Array.of(
      Infinity,
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
      -Infinity,
    );
    for (let i: number = 0; i < corner.length; i += 3) {
      const vx: number = corner[i]!;
      const vy: number = corner[i + 1]!;
      const vz: number = corner[i + 2]!;
      if (vx < box[0]!) box[0] = vx;
      if (vx > box[3]!) box[3] = vx;
      if (vy < box[1]!) box[1] = vy;
      if (vy > box[4]!) box[4] = vy;
      if (vz < box[2]!) box[2] = vz;
      if (vz > box[5]!) box[5] = vz;
    }
    return {
      box,
      order,
      corner,
      leftChild: Int32Array.of(-1),
      rightChild: Int32Array.of(-1),
      first: Int32Array.of(0),
      span: Int32Array.of(count),
    };
  }

  // Precompute per-triangle bounds and centroids once for all hierarchy levels.
  const triBounds: Float64Array = new Float64Array(6 * count);
  const centroids: Float64Array = new Float64Array(3 * count);
  for (let t: number = 0; t < count; ++t) {
    const base: number = 9 * t;
    const bBase: number = 6 * t;
    const cBase: number = 3 * t;

    const x0: number = corner[base]!;
    const x1: number = corner[base + 3]!;
    const x2: number = corner[base + 6]!;
    const minX: number = x0 < x1 ? (x0 < x2 ? x0 : x2) : x1 < x2 ? x1 : x2;
    const maxX: number = x0 > x1 ? (x0 > x2 ? x0 : x2) : x1 > x2 ? x1 : x2;
    triBounds[bBase] = minX;
    triBounds[bBase + 3] = maxX;
    if (minX >= -THIRD_MAX_VALUE && maxX <= THIRD_MAX_VALUE) {
      centroids[cBase] = (x0 + x1 + x2) / 3;
    } else {
      const sx: number = Math.max(-minX, maxX);
      centroids[cBase] = ((x0 / sx + x1 / sx + x2 / sx) / 3) * sx;
    }

    const y0: number = corner[base + 1]!;
    const y1: number = corner[base + 4]!;
    const y2: number = corner[base + 7]!;
    const minY: number = y0 < y1 ? (y0 < y2 ? y0 : y2) : y1 < y2 ? y1 : y2;
    const maxY: number = y0 > y1 ? (y0 > y2 ? y0 : y2) : y1 > y2 ? y1 : y2;
    triBounds[bBase + 1] = minY;
    triBounds[bBase + 4] = maxY;
    if (minY >= -THIRD_MAX_VALUE && maxY <= THIRD_MAX_VALUE) {
      centroids[cBase + 1] = (y0 + y1 + y2) / 3;
    } else {
      const sy: number = Math.max(-minY, maxY);
      centroids[cBase + 1] = ((y0 / sy + y1 / sy + y2 / sy) / 3) * sy;
    }

    const z0: number = corner[base + 2]!;
    const z1: number = corner[base + 5]!;
    const z2: number = corner[base + 8]!;
    const minZ: number = z0 < z1 ? (z0 < z2 ? z0 : z2) : z1 < z2 ? z1 : z2;
    const maxZ: number = z0 > z1 ? (z0 > z2 ? z0 : z2) : z1 > z2 ? z1 : z2;
    triBounds[bBase + 2] = minZ;
    triBounds[bBase + 5] = maxZ;
    if (minZ >= -THIRD_MAX_VALUE && maxZ <= THIRD_MAX_VALUE) {
      centroids[cBase + 2] = (z0 + z1 + z2) / 3;
    } else {
      const sz: number = Math.max(-minZ, maxZ);
      centroids[cBase + 2] = ((z0 / sz + z1 / sz + z2 / sz) / 3) * sz;
    }
  }

  // Call-local reusable binning scratch (zero module-level mutable state).
  const bucketCount: Int32Array = new Int32Array(SAH_BUCKETS);
  const bucketMin: Float64Array = new Float64Array(3 * SAH_BUCKETS);
  const bucketMax: Float64Array = new Float64Array(3 * SAH_BUCKETS);
  const splitCost: Float64Array = new Float64Array(SAH_SPLITS);
  const splitLeftCount: Int32Array = new Int32Array(SAH_SPLITS);
  const scratchOrder: Int32Array = new Int32Array(count);
  const bucketIds: Uint8Array = new Uint8Array(count);

  const maxNodes: number = Math.max(1, 2 * count);
  const boxBuf: Float64Array = new Float64Array(6 * maxNodes);
  const leftBuf: Int32Array = new Int32Array(maxNodes);
  const rightBuf: Int32Array = new Int32Array(maxNodes);
  const firstBuf: Int32Array = new Int32Array(maxNodes);
  const spanBuf: Int32Array = new Int32Array(maxNodes);
  let nodeCount: number = 0;

  function bucketOf(
    c: number,
    cLow: number,
    halfSpan: number,
  ): number {
    const raw: number = Math.floor(
      SAH_BUCKETS * ((0.5 * c - 0.5 * cLow) / halfSpan),
    );
    return raw <= 0 ? 0 : raw >= SAH_BUCKETS ? SAH_BUCKETS - 1 : raw;
  }

  function sortLeafRange(from: number, to: number, axis: number): void {
    for (let i: number = from + 1; i < to; ++i) {
      const key: number = order[i]!;
      const keyC: number = centroids[3 * key + axis]!;
      let j: number = i - 1;
      while (j >= from) {
        const cur: number = order[j]!;
        const curC: number = centroids[3 * cur + axis]!;
        if (curC < keyC || (curC === keyC && cur <= key)) break;
        order[j + 1] = cur;
        --j;
      }
      order[j + 1] = key;
    }
  }

  function build(
    from: number,
    to: number,
    priorAxis: number,
  ): number {
    const node: number = nodeCount++;
    let low0: number = Infinity;
    let low1: number = Infinity;
    let low2: number = Infinity;
    let high0: number = -Infinity;
    let high1: number = -Infinity;
    let high2: number = -Infinity;
    let cLow0: number = Infinity;
    let cLow1: number = Infinity;
    let cLow2: number = Infinity;
    let cHigh0: number = -Infinity;
    let cHigh1: number = -Infinity;
    let cHigh2: number = -Infinity;

    for (let i: number = from; i < to; ++i) {
      const t: number = order[i]!;
      const bBase: number = 6 * t;
      const b0: number = triBounds[bBase]!;
      const b1: number = triBounds[bBase + 1]!;
      const b2: number = triBounds[bBase + 2]!;
      const b3: number = triBounds[bBase + 3]!;
      const b4: number = triBounds[bBase + 4]!;
      const b5: number = triBounds[bBase + 5]!;
      if (b0 < low0) low0 = b0;
      if (b1 < low1) low1 = b1;
      if (b2 < low2) low2 = b2;
      if (b3 > high0) high0 = b3;
      if (b4 > high1) high1 = b4;
      if (b5 > high2) high2 = b5;

      const cBase: number = 3 * t;
      const c0: number = centroids[cBase]!;
      const c1: number = centroids[cBase + 1]!;
      const c2: number = centroids[cBase + 2]!;
      if (c0 < cLow0) cLow0 = c0;
      if (c1 < cLow1) cLow1 = c1;
      if (c2 < cLow2) cLow2 = c2;
      if (c0 > cHigh0) cHigh0 = c0;
      if (c1 > cHigh1) cHigh1 = c1;
      if (c2 > cHigh2) cHigh2 = c2;
    }

    const nBox: number = 6 * node;
    boxBuf[nBox] = low0;
    boxBuf[nBox + 1] = low1;
    boxBuf[nBox + 2] = low2;
    boxBuf[nBox + 3] = high0;
    boxBuf[nBox + 4] = high1;
    boxBuf[nBox + 5] = high2;
    leftBuf[node] = -1;
    rightBuf[node] = -1;
    firstBuf[node] = from;
    const primCount: number = to - from;
    spanBuf[node] = primCount;

    const hs0: number = 0.5 * cHigh0 - 0.5 * cLow0;
    const hs1: number = 0.5 * cHigh1 - 0.5 * cLow1;
    const hs2: number = 0.5 * cHigh2 - 0.5 * cLow2;
    let widestAxis: number = 0;
    let widestSpan: number = hs0;
    let widestLow: number = cLow0;
    if (hs1 > widestSpan) {
      widestAxis = 1;
      widestSpan = hs1;
      widestLow = cLow1;
    }
    if (hs2 > widestSpan) {
      widestAxis = 2;
      widestSpan = hs2;
      widestLow = cLow2;
    }

    if (primCount <= MAX_LEAF_SIZE || widestSpan <= 0) {
      if (priorAxis >= 0 && primCount > 1)
        // Leaf order affects the raw sign of tied zero travel and early exits.
        sortLeafRange(from, to, priorAxis);
      return node;
    }

    const parentScale: number = Math.max(
      0.5 * high0 - 0.5 * low0,
      0.5 * high1 - 0.5 * low1,
      0.5 * high2 - 0.5 * low2,
    );
    const parentArea: number =
      parentScale > 0
        ? scaledHalfSurfaceArea(
            low0,
            low1,
            low2,
            high0,
            high1,
            high2,
            parentScale,
          )
        : 0;

    let bestBucket: number = -1;
    let bestCost: number = Infinity;
    let bestLeftCount: number = 0;

    if (parentArea > 0) {
      const axis: number = widestAxis;
      const axisSpan: number = widestSpan;
      const axisLow: number = widestLow;

      bucketCount.fill(0);
      bucketMin.fill(Infinity);
      bucketMax.fill(-Infinity);

      for (let i: number = from; i < to; ++i) {
        const t: number = order[i]!;
        const b: number = bucketOf(centroids[3 * t + axis]!, axisLow, axisSpan);
        bucketIds[i] = b;
        bucketCount[b] = bucketCount[b]! + 1;
        const bBase: number = 6 * t;
        const slot: number = 3 * b;
        const tb0: number = triBounds[bBase]!;
        const tb1: number = triBounds[bBase + 1]!;
        const tb2: number = triBounds[bBase + 2]!;
        const tb3: number = triBounds[bBase + 3]!;
        const tb4: number = triBounds[bBase + 4]!;
        const tb5: number = triBounds[bBase + 5]!;
        if (tb0 < bucketMin[slot]!) bucketMin[slot] = tb0;
        if (tb1 < bucketMin[slot + 1]!) bucketMin[slot + 1] = tb1;
        if (tb2 < bucketMin[slot + 2]!) bucketMin[slot + 2] = tb2;
        if (tb3 > bucketMax[slot]!) bucketMax[slot] = tb3;
        if (tb4 > bucketMax[slot + 1]!) bucketMax[slot + 1] = tb4;
        if (tb5 > bucketMax[slot + 2]!) bucketMax[slot + 2] = tb5;
      }

      // Forward prefix scan over splits 0..SAH_SPLITS-1.
      let countBelow: number = 0;
      let minB0: number = Infinity;
      let minB1: number = Infinity;
      let minB2: number = Infinity;
      let maxB0: number = -Infinity;
      let maxB1: number = -Infinity;
      let maxB2: number = -Infinity;
      for (let s: number = 0; s < SAH_SPLITS; ++s) {
        const c: number = bucketCount[s]!;
        if (c > 0) {
          const slot: number = 3 * s;
          if (bucketMin[slot]! < minB0) minB0 = bucketMin[slot]!;
          if (bucketMin[slot + 1]! < minB1) minB1 = bucketMin[slot + 1]!;
          if (bucketMin[slot + 2]! < minB2) minB2 = bucketMin[slot + 2]!;
          if (bucketMax[slot]! > maxB0) maxB0 = bucketMax[slot]!;
          if (bucketMax[slot + 1]! > maxB1) maxB1 = bucketMax[slot + 1]!;
          if (bucketMax[slot + 2]! > maxB2) maxB2 = bucketMax[slot + 2]!;
          countBelow += c;
        }
        splitLeftCount[s] = countBelow;
        splitCost[s] =
          countBelow > 0
            ? countBelow *
              scaledHalfSurfaceArea(
                minB0,
                minB1,
                minB2,
                maxB0,
                maxB1,
                maxB2,
                parentScale,
              )
            : 0;
      }

      // Backward suffix scan over splits SAH_SPLITS..1.
      let countAbove: number = 0;
      let minA0: number = Infinity;
      let minA1: number = Infinity;
      let minA2: number = Infinity;
      let maxA0: number = -Infinity;
      let maxA1: number = -Infinity;
      let maxA2: number = -Infinity;
      for (let s: number = SAH_SPLITS; s >= 1; --s) {
        const c: number = bucketCount[s]!;
        if (c > 0) {
          const slot: number = 3 * s;
          if (bucketMin[slot]! < minA0) minA0 = bucketMin[slot]!;
          if (bucketMin[slot + 1]! < minA1) minA1 = bucketMin[slot + 1]!;
          if (bucketMin[slot + 2]! < minA2) minA2 = bucketMin[slot + 2]!;
          if (bucketMax[slot]! > maxA0) maxA0 = bucketMax[slot]!;
          if (bucketMax[slot + 1]! > maxA1) maxA1 = bucketMax[slot + 1]!;
          if (bucketMax[slot + 2]! > maxA2) maxA2 = bucketMax[slot + 2]!;
          countAbove += c;
        }
        const leftN: number = splitLeftCount[s - 1]!;
        if (leftN > 0 && countAbove > 0) {
          const totalAreaCost: number =
            splitCost[s - 1]! +
            countAbove *
              scaledHalfSurfaceArea(
                minA0,
                minA1,
                minA2,
                maxA0,
                maxA1,
                maxA2,
                parentScale,
              );
          // Strictly `<` enforces deterministic lowest-bucket tie-breaking.
          if (totalAreaCost < bestCost) {
            bestCost = totalAreaCost;
            bestBucket = s - 1;
            bestLeftCount = leftN;
          }
        }
      }
    }

    const chosenAxis: number = widestAxis;
    let middle: number;
    if (bestBucket >= 0 && bestLeftCount > 0 && bestLeftCount < primCount) {
      let leftCursor: number = from;
      let rightCursor: number = from + bestLeftCount;
      for (let i: number = from; i < to; ++i) {
        if (bucketIds[i]! <= bestBucket) scratchOrder[leftCursor++] = order[i]!;
        else scratchOrder[rightCursor++] = order[i]!;
      }
      order.set(scratchOrder.subarray(from, to), from);
      middle = from + bestLeftCount;
    } else {
      middle = from + Math.floor(primCount / 2);
      // Deterministic tie-breaking: chosen split axis -> original triangle ordinal.
      const compare = (a: number, b: number): number => {
        const x: number = centroids[3 * a + chosenAxis]!;
        const y: number = centroids[3 * b + chosenAxis]!;
        if (x < y) return -1;
        if (x > y) return 1;
        return a - b;
      };
      partitionMeshOrdinals(order, middle, from, to - 1, compare);
    }

    leftBuf[node] = build(from, middle, chosenAxis);
    rightBuf[node] = build(middle, to, chosenAxis);
    spanBuf[node] = 0;
    return node;
  }

  if (count > 0) build(0, count, -1);
  // Keep the original binary64 corner coordinates. Reconstructing a shared
  // endpoint as a + (b - a) would let neighbouring triangles disagree.
  const sorted: Float64Array = new Float64Array(9 * count);
  for (let i: number = 0; i < count; ++i) {
    const dst: number = 9 * i;
    const src: number = 9 * order[i]!;
    sorted[dst] = corner[src]!;
    sorted[dst + 1] = corner[src + 1]!;
    sorted[dst + 2] = corner[src + 2]!;
    sorted[dst + 3] = corner[src + 3]!;
    sorted[dst + 4] = corner[src + 4]!;
    sorted[dst + 5] = corner[src + 5]!;
    sorted[dst + 6] = corner[src + 6]!;
    sorted[dst + 7] = corner[src + 7]!;
    sorted[dst + 8] = corner[src + 8]!;
  }
  return {
    box: boxBuf.slice(0, 6 * nodeCount),
    leftChild: leftBuf.slice(0, nodeCount),
    rightChild: rightBuf.slice(0, nodeCount),
    first: firstBuf.slice(0, nodeCount),
    span: spanBuf.slice(0, nodeCount),
    order,
    corner: sorted,
  };
}

function scaledHalfSurfaceArea(
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  parentScale: number,
): number {
  const dx: number = (0.5 * maxX - 0.5 * minX) / parentScale;
  const dy: number = (0.5 * maxY - 0.5 * minY) / parentScale;
  const dz: number = (0.5 * maxZ - 0.5 * minZ) / parentScale;
  return dx * dy + dy * dz + dz * dx;
}
