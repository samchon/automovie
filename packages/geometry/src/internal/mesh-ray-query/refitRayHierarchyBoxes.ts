import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

/**
 * Refit a ray hierarchy's node boxes to moved vertices of the same topology.
 *
 * The node tree, leaf ranges and traversal order stay those of the initial
 * build. Leaf boxes are rescanned from the current triangle corners and each
 * interior box is the union of its children, visited bottom-up: nodes are
 * numbered in preorder, so every child follows its parent and a reverse sweep
 * reaches both children before the parent.
 * https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L942-L1027
 *
 * With `moved`, only the leaves of a named vertex are rescanned and only the
 * boxes above them are merged. All else keeps what the last refit wrote into
 * the same buffers, so the result is that of a whole refit.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the bottom-up
 * refit of a box hierarchy
 * @param triangles Receives each triangle's own lower and upper bounds in
 *   original mesh order when a query also compares primitives inside leaves.
 *   As in Bullet's btGImpactBvh::refit, each primitive contributes one box.
 *   https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/src/BulletCollision/Gimpact/btGImpactBvh.cpp#L195-L231
 * @param outBox Receives the boxes. Without one that holds every node a new array is
 *   made and the whole tree refitted, whatever `moved` names.
 */
export function refitRayHierarchyBoxes(
  tree: Pick<IRayHierarchy, "leftChild" | "rightChild" | "first" | "span" | "order">,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  triangles?: Float64Array,
  outBox?: Float64Array,
  /** Receives the posed triangles in leaf order for nearest-point and ray queries. */
  corners?: Float64Array,
  /** One for prepared scalar offsets, three for ordinary vertex indices. */
  stride: 1 | 3 = 3,
  /**
   * One flag for each vertex, set on every vertex that has changed since the
   * last refit into the same buffers. A change of the sign of zero counts.
   */
  moved?: ArrayLike<number>,
): Float64Array {
  const { leftChild, rightChild, first, span, order } = tree;
  const nodeCount: number = leftChild.length;
  const kept: boolean = outBox !== undefined && outBox.length >= 6 * nodeCount;
  const box: Float64Array = kept ? outBox! : new Float64Array(6 * nodeCount);
  const dirty: Uint8Array | undefined =
    kept && moved !== undefined ? new Uint8Array(nodeCount) : undefined;
  for (let node: number = nodeCount - 1; node >= 0; --node) {
    const at: number = 6 * node;
    const left: number = leftChild[node]!;
    if (dirty !== undefined) {
      let changed: boolean = false;
      if (left >= 0)
        changed = dirty[left] === 1 || dirty[rightChild[node]!] === 1;
      else {
        const end: number = first[node]! + span[node]!;
        for (let i: number = first[node]!; i < end && !changed; ++i) {
          const ti: number = 3 * order[i]!;
          for (let k: number = ti; k < ti + 3 && !changed; ++k)
            changed = moved![(stride * indices[k]!) / 3] === 1;
        }
      }
      if (!changed) continue;
      dirty[node] = 1;
    }
    if (left >= 0) {
      const l: number = 6 * left;
      const r: number = 6 * rightChild[node]!;
      const l0: number = box[l]!;
      const r0: number = box[r]!;
      box[at] = l0 < r0 ? l0 : r0;
      const l1: number = box[l + 1]!;
      const r1: number = box[r + 1]!;
      box[at + 1] = l1 < r1 ? l1 : r1;
      const l2: number = box[l + 2]!;
      const r2: number = box[r + 2]!;
      box[at + 2] = l2 < r2 ? l2 : r2;
      const l3: number = box[l + 3]!;
      const r3: number = box[r + 3]!;
      box[at + 3] = l3 > r3 ? l3 : r3;
      const l4: number = box[l + 4]!;
      const r4: number = box[r + 4]!;
      box[at + 4] = l4 > r4 ? l4 : r4;
      const l5: number = box[l + 5]!;
      const r5: number = box[r + 5]!;
      box[at + 5] = l5 > r5 ? l5 : r5;
      continue;
    }
    let lowX: number = Infinity;
    let lowY: number = Infinity;
    let lowZ: number = Infinity;
    let highX: number = -Infinity;
    let highY: number = -Infinity;
    let highZ: number = -Infinity;
    const end: number = first[node]! + span[node]!;
    for (let i: number = first[node]!; i < end; ++i) {
      const t: number = order[i]!;
      const ti: number = 3 * t;
      const pa: number = stride * indices[ti]!;
      const pb: number = stride * indices[ti + 1]!;
      const pc: number = stride * indices[ti + 2]!;
      const ax: number = positions[pa]!;
      const bx: number = positions[pb]!;
      const cx: number = positions[pc]!;
      const minX: number = ax < bx ? (ax < cx ? ax : cx) : bx < cx ? bx : cx;
      const maxX: number = ax > bx ? (ax > cx ? ax : cx) : bx > cx ? bx : cx;
      const ay: number = positions[pa + 1]!;
      const by: number = positions[pb + 1]!;
      const cy: number = positions[pc + 1]!;
      const minY: number = ay < by ? (ay < cy ? ay : cy) : by < cy ? by : cy;
      const maxY: number = ay > by ? (ay > cy ? ay : cy) : by > cy ? by : cy;
      const az: number = positions[pa + 2]!;
      const bz: number = positions[pb + 2]!;
      const cz: number = positions[pc + 2]!;
      if (corners !== undefined) {
        const dst: number = 9 * i;
        corners[dst] = ax;
        corners[dst + 1] = ay;
        corners[dst + 2] = az;
        corners[dst + 3] = bx;
        corners[dst + 4] = by;
        corners[dst + 5] = bz;
        corners[dst + 6] = cx;
        corners[dst + 7] = cy;
        corners[dst + 8] = cz;
      }
      const minZ: number = az < bz ? (az < cz ? az : cz) : bz < cz ? bz : cz;
      const maxZ: number = az > bz ? (az > cz ? az : cz) : bz > cz ? bz : cz;
      if (triangles !== undefined) {
        const tb: number = 6 * t;
        triangles[tb] = minX;
        triangles[tb + 1] = minY;
        triangles[tb + 2] = minZ;
        triangles[tb + 3] = maxX;
        triangles[tb + 4] = maxY;
        triangles[tb + 5] = maxZ;
      }
      if (minX < lowX) lowX = minX;
      if (minY < lowY) lowY = minY;
      if (minZ < lowZ) lowZ = minZ;
      if (maxX > highX) highX = maxX;
      if (maxY > highY) highY = maxY;
      if (maxZ > highZ) highZ = maxZ;
    }
    box[at] = lowX;
    box[at + 1] = lowY;
    box[at + 2] = lowZ;
    box[at + 3] = highX;
    box[at + 4] = highY;
    box[at + 5] = highZ;
  }
  return box;
}
