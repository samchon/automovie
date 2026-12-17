import type { IRayHierarchy } from "./IRayHierarchy";
import { centroid } from "./centroid";
import { partitionMeshOrdinals } from "./partitionMeshOrdinals";

/**
 * Build the median-split hierarchy and the per-triangle corner table of a mesh.
 *
 * Each node splits its range at the median centroid along its widest centroid
 * axis, so every original triangle lands in exactly one leaf of at most four
 * triangles, or in a larger leaf whose centroids coincide. The corner table and
 * the growable construction lists become garbage once the typed results exist.
 *
 * @param positions Flat XYZ vertex coordinates.
 * @param indices Three vertex indices per triangle.
 * @param linear Keep all faces in one leaf for a single ray.
 * @returns The hierarchy in traversal order.
 * @see https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/accelerators/bvh.cpp#L294
 */
export function buildRayHierarchy(
  positions: readonly number[],
  indices: readonly number[],
  linear: boolean = false,
): IRayHierarchy {
  const count: number = indices.length / 3;
  // Triangle corners, flat: a, b, c for each triangle.
  const corner: Float64Array = new Float64Array(9 * count);
  for (let t: number = 0; t < count; ++t)
    for (let k: number = 0; k < 3; ++k)
      for (let axis: number = 0; axis < 3; ++axis)
        corner[9 * t + 3 * k + axis] =
          positions[3 * indices[3 * t + k]! + axis]!;
  const order: Int32Array = new Int32Array(count);
  for (let t: number = 0; t < count; ++t) order[t] = t;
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
    for (let i: number = 0; i < corner.length; i += 3)
      for (let axis: number = 0; axis < 3; ++axis) {
        const value: number = corner[i + axis]!;
        if (value < box[axis]!) box[axis] = value;
        if (value > box[axis + 3]!) box[axis + 3] = value;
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
  // Each triangle's centroid is fixed for all levels of the build.
  const centroids: Float64Array = new Float64Array(3 * count);
  for (let t: number = 0; t < count; ++t)
    for (let axis: number = 0; axis < 3; ++axis)
      centroids[3 * t + axis] = centroid(corner, t, axis);
  const bounds: number[] = [];
  const left: number[] = [];
  const right: number[] = [];
  const start: number[] = [];
  const size: number[] = [];
  function build(
    from: number,
    to: number,
    priorAxes: readonly number[],
    priorCompare?: (a: number, b: number) => number,
  ): number {
    const node: number = left.length;
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    const clow: number[] = [Infinity, Infinity, Infinity];
    const chigh: number[] = [-Infinity, -Infinity, -Infinity];
    for (let i: number = from; i < to; ++i) {
      const t: number = order[i]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        for (let k: number = 0; k < 3; ++k) {
          const value: number = corner[9 * t + 3 * k + axis]!;
          if (value < low[axis]!) low[axis] = value;
          if (value > high[axis]!) high[axis] = value;
        }
        const c: number = centroids[3 * t + axis]!;
        if (c < clow[axis]!) clow[axis] = c;
        if (c > chigh[axis]!) chigh[axis] = c;
      }
    }
    bounds.push(...low, ...high);
    left.push(-1);
    right.push(-1);
    start.push(from);
    size.push(to - from);
    let axis: number = 0;
    for (let candidate: number = 1; candidate < 3; candidate++)
      if (chigh[candidate]! - clow[candidate]! > chigh[axis]! - clow[axis]!)
        axis = candidate;
    if (to - from <= 4 || chigh[axis]! - clow[axis]! <= 0) {
      if (priorCompare !== undefined && to - from > 1)
        // Leaf order affects the raw sign of tied zero travel and early exits.
        order.subarray(from, to).sort(priorCompare);
      return node;
    }
    // PBRT v3 BVHAccel::recursiveBuild (EqualCounts) partitions at the median.
    // A stable sort would retain the parent order at equal centroids. Its key
    // is the most recent split axis first, with original ordinal as the last
    // tie break. Keep that key so the children have the same membership.
    const axes: readonly number[] = [
      axis,
      ...priorAxes.filter((prior: number): boolean => prior !== axis),
    ];
    const compare = (a: number, b: number): number => {
      for (const dimension of axes) {
        const x: number = centroids[3 * a + dimension]!;
        const y: number = centroids[3 * b + dimension]!;
        if (x < y) return -1;
        if (x > y) return 1;
      }
      return a - b;
    };
    const middle: number = from + Math.floor((to - from) / 2);
    partitionMeshOrdinals(order, middle, from, to - 1, compare);
    left[node] = build(from, middle, axes, compare);
    right[node] = build(middle, to, axes, compare);
    size[node] = 0;
    return node;
  }
  if (count > 0) build(0, count, []);
  // Keep the original binary64 corner coordinates. Reconstructing a shared
  // endpoint as a + (b - a) would let neighbouring triangles disagree.
  const sorted: Float64Array = new Float64Array(9 * count);
  for (let i: number = 0; i < count; ++i)
    for (let k: number = 0; k < 9; ++k)
      sorted[9 * i + k] = corner[9 * order[i]! + k]!;
  return {
    box: new Float64Array(bounds),
    leftChild: Int32Array.from(left),
    rightChild: Int32Array.from(right),
    first: Int32Array.from(start),
    span: Int32Array.from(size),
    order,
    corner: sorted,
  };
}
