import type { IFastWindingBvh } from "./IFastWindingBvh";

interface IBvhNode {
  left: number;
  right: number;
  start: number;
  count: number;
}

/**
 * Build a preorder median-split static BVH over primitive AABBs so reverse linear node
 * index order is strictly bottom-up.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): bottom-up refitted static box hierarchy
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): static AABB tree topology
 */
export function buildFastWindingBvh(
  primCount: number,
  primBounds: Float64Array,
): IFastWindingBvh {
  // Maximum primitives per BVH leaf (4, dimensionless count; Barill et al. 2018 /
  // Bullet / FCL static AABB tree leaf threshold for any mesh size).
  const LEAF_LIMIT: number = 4;
  const order: Int32Array = new Int32Array(primCount);
  for (let i: number = 0; i < primCount; ++i) order[i] = i;
  const nodes: IBvhNode[] = [];
  const centroids: Float64Array = new Float64Array(3 * primCount);
  for (let i: number = 0; i < primCount; ++i) {
    centroids[3 * i] = 0.5 * (primBounds[6 * i]! + primBounds[6 * i + 3]!);
    centroids[3 * i + 1] =
      0.5 * (primBounds[6 * i + 1]! + primBounds[6 * i + 4]!);
    centroids[3 * i + 2] =
      0.5 * (primBounds[6 * i + 2]! + primBounds[6 * i + 5]!);
  }

  function build(s: number, c: number): number {
    const id: number = nodes.length;
    nodes.push({ left: -1, right: -1, start: s, count: c });
    if (c <= LEAF_LIMIT) return id;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = s; i < s + c; ++i) {
      const p: number = order[i]!;
      const cx: number = centroids[3 * p]!;
      const cy: number = centroids[3 * p + 1]!;
      const cz: number = centroids[3 * p + 2]!;
      if (cx < minX) minX = cx;
      if (cx > maxX) maxX = cx;
      if (cy < minY) minY = cy;
      if (cy > maxY) maxY = cy;
      if (cz < minZ) minZ = cz;
      if (cz > maxZ) maxZ = cz;
    }
    const dx: number = maxX - minX;
    const dy: number = maxY - minY;
    const dz: number = maxZ - minZ;
    const axis: number = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2;
    const mid: number =
      axis === 0
        ? 0.5 * (minX + maxX)
        : axis === 1
          ? 0.5 * (minY + maxY)
          : 0.5 * (minZ + maxZ);
    let i: number = s;
    let j: number = s + c - 1;
    while (i <= j) {
      if (centroids[3 * order[i]! + axis]! < mid) {
        ++i;
      } else {
        const tmp: number = order[i]!;
        order[i] = order[j]!;
        order[j] = tmp;
        --j;
      }
    }
    let leftCount: number = i - s;
    if (leftCount === 0 || leftCount === c) leftCount = c >> 1;
    const leftId: number = build(s, leftCount);
    const rightId: number = build(s + leftCount, c - leftCount);
    nodes[id]!.left = leftId;
    nodes[id]!.right = rightId;
    nodes[id]!.count = 0;
    return id;
  }

  build(0, primCount);
  const nodeCount: number = nodes.length;
  const left: Int32Array = new Int32Array(nodeCount);
  const right: Int32Array = new Int32Array(nodeCount);
  const start: Int32Array = new Int32Array(nodeCount);
  const count: Int32Array = new Int32Array(nodeCount);
  let maxLeafCount: number = 0;
  for (let i: number = 0; i < nodeCount; ++i) {
    left[i] = nodes[i]!.left;
    right[i] = nodes[i]!.right;
    start[i] = nodes[i]!.start;
    count[i] = nodes[i]!.count;
    if (count[i]! > maxLeafCount) maxLeafCount = count[i]!;
  }
  return { order, left, right, start, count, nodeCount, maxLeafCount };
}
