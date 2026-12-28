import type { IFastWindingBvh } from "./IFastWindingBvh";

/** Most primitives in a leaf (Barill et al. 2018, and the static trees of Bullet and FCL). */
const LEAF_LIMIT: number = 4;

/**
 * Levels that may split at the middle of the centroids' extent. Below them every range is halved,
 * so with fewer than 2^31 primitives no leaf lies deeper than 61 and a walk of the tree never
 * holds more than 64 nodes.
 */
const MIDPOINT_LEVELS: number = 32;

/**
 * Build a preorder static BVH over primitive AABBs so reverse linear node index order is strictly
 * bottom-up.
 *
 * A range splits at the middle of its centroids' widest extent. Centroids that crowd together step
 * by step toward one place would leave a single one behind at each split, so a range that is still
 * large after {@link MIDPOINT_LEVELS} such splits is sorted once along its widest axis and halved
 * from there on, as introsort bounds quicksort.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): bottom-up refitted static box hierarchy
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): static AABB tree topology
 * @reference Musser 1997, Introspective Sorting and Selection Algorithms
 */
export function buildFastWindingBvh(
  primCount: number,
  primBounds: Float64Array,
): IFastWindingBvh {
  const order: Int32Array = new Int32Array(primCount);
  for (let i: number = 0; i < primCount; ++i) order[i] = i;
  // Every leaf but that of an empty tree holds a primitive.
  const capacity: number = Math.max(1, 2 * primCount - 1);
  const left: Int32Array = new Int32Array(capacity).fill(-1);
  const right: Int32Array = new Int32Array(capacity).fill(-1);
  const start: Int32Array = new Int32Array(capacity);
  const count: Int32Array = new Int32Array(capacity);
  let nodeCount: number = 0;
  let maxLeafCount: number = 0;
  const centroids: Float64Array = new Float64Array(3 * primCount);
  for (let i: number = 0; i < primCount; ++i) {
    centroids[3 * i] = 0.5 * (primBounds[6 * i]! + primBounds[6 * i + 3]!);
    centroids[3 * i + 1] =
      0.5 * (primBounds[6 * i + 1]! + primBounds[6 * i + 4]!);
    centroids[3 * i + 2] =
      0.5 * (primBounds[6 * i + 2]! + primBounds[6 * i + 5]!);
  }

  /** Least and greatest centroid coordinates of a range. */
  function extentOf(s: number, c: number): Extent {
    const extent: Extent = emptyExtent();
    for (let i: number = s; i < s + c; ++i) widen(extent, centroids, order[i]!);
    return extent;
  }

  /** Open a node and tell its index; a small one is a leaf. */
  function open(s: number, c: number): number {
    const id: number = nodeCount++;
    start[id] = s;
    if (c > LEAF_LIMIT) return id;
    count[id] = c;
    if (c > maxLeafCount) maxLeafCount = c;
    return id;
  }

  /** Halve a range that lies in order already. */
  function halve(s: number, c: number): number {
    const id: number = open(s, c);
    if (c <= LEAF_LIMIT) return id;
    left[id] = halve(s, c >> 1);
    right[id] = halve(s + (c >> 1), c - (c >> 1));
    return id;
  }

  function build(s: number, c: number, extent: Extent, level: number): number {
    if (c <= LEAF_LIMIT) return open(s, c);
    const dx: number = extent[3] - extent[0];
    const dy: number = extent[4] - extent[1];
    const dz: number = extent[5] - extent[2];
    const axis: 0 | 1 | 2 = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2;
    if (level === MIDPOINT_LEVELS) {
      order.subarray(s, s + c).sort(
        (a: number, b: number): number =>
          centroids[3 * a + axis]! - centroids[3 * b + axis]! || a - b,
      );
      return halve(s, c);
    }
    const id: number = open(s, c);
    const mid: number = 0.5 * (extent[axis] + extent[axis + 3]!);
    let lower: Extent = emptyExtent();
    let upper: Extent = emptyExtent();
    let i: number = s;
    let j: number = s + c - 1;
    while (i <= j) {
      const p: number = order[i]!;
      if (centroids[3 * p + axis]! < mid) {
        widen(lower, centroids, p);
        ++i;
      } else {
        widen(upper, centroids, p);
        order[i] = order[j]!;
        order[j] = p;
        --j;
      }
    }
    let leftCount: number = i - s;
    if (leftCount === 0 || leftCount === c) {
      leftCount = c >> 1;
      lower = extentOf(s, leftCount);
      upper = extentOf(s + leftCount, c - leftCount);
    }
    left[id] = build(s, leftCount, lower, level + 1);
    right[id] = build(s + leftCount, c - leftCount, upper, level + 1);
    return id;
  }

  build(0, primCount, extentOf(0, primCount), 0);
  return {
    order,
    left: left.slice(0, nodeCount),
    right: right.slice(0, nodeCount),
    start: start.slice(0, nodeCount),
    count: count.slice(0, nodeCount),
    nodeCount,
    maxLeafCount,
  };
}

/** Least x, y, z and greatest x, y, z. */
type Extent = [number, number, number, number, number, number];

function emptyExtent(): Extent {
  return [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
}

function widen(extent: Extent, centroids: Float64Array, p: number): void {
  const x: number = centroids[3 * p]!;
  const y: number = centroids[3 * p + 1]!;
  const z: number = centroids[3 * p + 2]!;
  if (x < extent[0]) extent[0] = x;
  if (x > extent[3]) extent[3] = x;
  if (y < extent[1]) extent[1] = y;
  if (y > extent[4]) extent[4] = y;
  if (z < extent[2]) extent[2] = z;
  if (z > extent[5]) extent[5] = z;
}
