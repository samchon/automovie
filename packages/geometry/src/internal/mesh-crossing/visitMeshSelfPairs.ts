import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

/**
 * Visit candidate crossings and facing pairs, each unordered pair once.
 *
 * Beyond the coplanar gap a pair can only face. Bound the dot product of
 * the nodes' winding normals from below to discard directions that cannot
 * oppose one another. A positive margin needs one XYZ normal per triangle, of
 * any length, whose products of two stay within binary64.
 *
 * `gap` is the distance in metres that rounding can leave between two boxes
 * whose triangles share a plane and overlap in it.
 *
 * Bullet's `btDbvt::collideTT` walks a tree against itself: a node paired with
 * itself descends to its children paired with themselves and with each other,
 * and two distinct nodes descend while their boxes meet, splitting each one
 * that is internal. A leaf paired with itself visits its own triangles pair by
 * pair, which Bullet's single-object leaves never hold. A visit that returns
 * true ends the walk. With a mask from a complete previous census, visit
 * only pairs incident on at least one changed triangle.
 * https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/src/BulletCollision/BroadphaseCollision/btDbvt.h#L822-L880
 * (zlib)
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the descent of a box
 * tree against itself
 * @reference [pbrt-v4](https://github.com/mmp/pbrt-v4): the bounds of an interval
 * product
 */
export function visitMeshSelfPairs(
  tree: Pick<IRayHierarchy, "leftChild" | "rightChild" | "first" | "span" | "order">,
  box: Float64Array,
  margin: number,
  gap: number,
  visit: (triangle: number, other: number) => unknown,
  normals: Float64Array,
  outNormalBounds?: Float64Array,
  changed?: Uint8Array,
  outChangedNodes?: Uint8Array,
): void {
  const { leftChild, rightChild, first, span, order } = tree;
  const nodeCount: number = leftChild.length;
  if (nodeCount === 0) return;
  const active = changed === undefined ? undefined :
    outChangedNodes && outChangedNodes.length >= nodeCount ? outChangedNodes : new Uint8Array(nodeCount);
  if (changed && active) {
    for (let node = nodeCount - 1; node >= 0; --node) {
      const left = leftChild[node]!;
      if (left >= 0) {
        active[node] = active[left]! | active[rightChild[node]!]!;
        continue;
      }
      active[node] = 0;
      const end = first[node]! + span[node]!;
      for (let i = first[node]!; i < end; ++i)
        if (changed[order[i]!]) {
          active[node] = 1;
          break;
        }
    }
    if (!active[0]) return;
  }
  const useNormalBounds: boolean = margin > gap;
  const bounds: Float64Array = !useNormalBounds
    ? new Float64Array(0)
    : outNormalBounds !== undefined && outNormalBounds.length >= box.length
      ? outNormalBounds
      : new Float64Array(box.length);
  if (useNormalBounds) {
    // Refit component intervals bottom-up like the position boxes.
    for (let node: number = nodeCount - 1; node >= 0; --node) {
      const at: number = 6 * node;
      const left: number = leftChild[node]!;
      if (left >= 0) {
        const l: number = 6 * left;
        const r: number = 6 * rightChild[node]!;
        bounds[at] = bounds[l]! < bounds[r]! ? bounds[l]! : bounds[r]!;
        bounds[at +
          1] =
          bounds[l + 1]! < bounds[r + 1]! ? bounds[l + 1]! : bounds[r + 1]!;
        bounds[at +
          2] =
          bounds[l + 2]! < bounds[r + 2]! ? bounds[l + 2]! : bounds[r + 2]!;
        bounds[at +
          3] =
          bounds[l + 3]! > bounds[r + 3]! ? bounds[l + 3]! : bounds[r + 3]!;
        bounds[at +
          4] =
          bounds[l + 4]! > bounds[r + 4]! ? bounds[l + 4]! : bounds[r + 4]!;
        bounds[at +
          5] =
          bounds[l + 5]! > bounds[r + 5]! ? bounds[l + 5]! : bounds[r + 5]!;
      } else {
        let lowX: number = Infinity;
        let lowY: number = Infinity;
        let lowZ: number = Infinity;
        let highX: number = -Infinity;
        let highY: number = -Infinity;
        let highZ: number = -Infinity;
        const end: number = first[node]! + span[node]!;
        for (let i: number = first[node]!; i < end; ++i) {
          const off: number = 3 * order[i]!;
          const nx: number = normals[off]!;
          const ny: number = normals[off + 1]!;
          const nz: number = normals[off + 2]!;
          if (nx < lowX) lowX = nx;
          if (nx > highX) highX = nx;
          if (ny < lowY) lowY = ny;
          if (ny > highY) highY = ny;
          if (nz < lowZ) lowZ = nz;
          if (nz > highZ) highZ = nz;
        }
        bounds[at] = lowX;
        bounds[at + 1] = lowY;
        bounds[at + 2] = lowZ;
        bounds[at + 3] = highX;
        bounds[at + 4] = highY;
        bounds[at + 5] = highZ;
      }
    }
  }
  // The square and the squared distance it is compared with are off by at most
  // eight roundings of their own size, or of the least number where they underflow.
  const margin2Slack: number = margin * margin +
    roundingBound(8, margin * margin) + 8 * Number.MIN_VALUE;
  const reach: number = Math.max(margin, gap);
  function meet(a: number, b: number): boolean {
    const p: number = 6 * a;
    const q: number = 6 * b;
    const ax0: number = box[p]!;
    const ax1: number = box[p + 3]!;
    const bx0: number = box[q]!;
    const bx1: number = box[q + 3]!;
    if (ax0 - reach > bx1 || bx0 - reach > ax1) return false;
    const ay0: number = box[p + 1]!;
    const ay1: number = box[p + 4]!;
    const by0: number = box[q + 1]!;
    const by1: number = box[q + 4]!;
    if (ay0 - reach > by1 || by0 - reach > ay1) return false;
    const az0: number = box[p + 2]!;
    const az1: number = box[p + 5]!;
    const bz0: number = box[q + 2]!;
    const bz1: number = box[q + 5]!;
    if (az0 - reach > bz1 || bz0 - reach > az1) return false;
    if (
      ax0 - gap <= bx1 &&
      bx0 - gap <= ax1 &&
      ay0 - gap <= by1 &&
      by0 - gap <= ay1 &&
      az0 - gap <= bz1 &&
      bz0 - gap <= az1
    )
      return true;
    // Exact Euclidean lower bound between two disjoint AABBs.
    const dx: number = ax0 > bx1 ? ax0 - bx1 : bx0 > ax1 ? bx0 - ax1 : 0;
    const dy: number = ay0 > by1 ? ay0 - by1 : by0 > ay1 ? by0 - ay1 : 0;
    const dz: number = az0 > bz1 ? az0 - bz1 : bz0 > az1 ? bz0 - az1 : 0;
    if (dx * dx + dy * dy + dz * dz > margin2Slack) return false;
    // PBRT v4 Interval::operator* uses the four endpoint products.
    // Here the predicate uses the same floating operations and axis order
    // as the bound, so monotonic rounding preserves the lower bound.
    // https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/math.h#L825-L833
    const al0: number = bounds[p]!;
    const ah0: number = bounds[p + 3]!;
    const bl0: number = bounds[q]!;
    const bh0: number = bounds[q + 3]!;
    let p0: number = al0 * bl0;
    let t0: number = ah0 * bl0;
    if (t0 < p0) p0 = t0;
    t0 = al0 * bh0;
    if (t0 < p0) p0 = t0;
    t0 = ah0 * bh0;
    if (t0 < p0) p0 = t0;

    const al1: number = bounds[p + 1]!;
    const ah1: number = bounds[p + 4]!;
    const bl1: number = bounds[q + 1]!;
    const bh1: number = bounds[q + 4]!;
    let p1: number = al1 * bl1;
    let t1: number = ah1 * bl1;
    if (t1 < p1) p1 = t1;
    t1 = al1 * bh1;
    if (t1 < p1) p1 = t1;
    t1 = ah1 * bh1;
    if (t1 < p1) p1 = t1;

    const al2: number = bounds[p + 2]!;
    const ah2: number = bounds[p + 5]!;
    const bl2: number = bounds[q + 2]!;
    const bh2: number = bounds[q + 5]!;
    let p2: number = al2 * bl2;
    let t2: number = ah2 * bl2;
    if (t2 < p2) p2 = t2;
    t2 = al2 * bh2;
    if (t2 < p2) p2 = t2;
    t2 = ah2 * bh2;
    if (t2 < p2) p2 = t2;

    return p0 + p1 + p2 < 0;
  }
  let stackCap: number = 256;
  let stack: Int32Array = new Int32Array(stackCap);
  stack[0] = 0;
  stack[1] = 0;
  let top: number = 2;
  while (top !== 0) {
    const b: number = stack[--top]!;
    const a: number = stack[--top]!;
    if (active && !active[a] && !active[b]) continue;
    const aLeft: number = leftChild[a]!;
    const bLeft: number = leftChild[b]!;
    const aLeaf: boolean = aLeft < 0;
    const bLeaf: boolean = bLeft < 0;
    if (a === b) {
      if (aLeaf) {
        const end: number = first[a]! + span[a]!;
        for (let i: number = first[a]!; i < end; ++i)
          for (let j: number = i + 1; j < end; ++j)
            if ((!changed || changed[order[i]!] || changed[order[j]!]) &&
              visit(order[i]!, order[j]!) === true) return;
      } else {
        if (top + 6 > stackCap) {
          stackCap <<= 1;
          const next: Int32Array = new Int32Array(stackCap);
          next.set(stack);
          stack = next;
        }
        const r: number = rightChild[a]!;
        stack[top++] = aLeft;
        stack[top++] = aLeft;
        stack[top++] = r;
        stack[top++] = r;
        stack[top++] = aLeft;
        stack[top++] = r;
      }
      continue;
    }
    if (!meet(a, b)) continue;
    if (aLeaf && bLeaf) {
      const aEnd: number = first[a]! + span[a]!;
      const bEnd: number = first[b]! + span[b]!;
      for (let i: number = first[a]!; i < aEnd; ++i)
        for (let j: number = first[b]!; j < bEnd; ++j)
          if ((!changed || changed[order[i]!] || changed[order[j]!]) &&
            visit(order[i]!, order[j]!) === true) return;
    } else {
      if (top + 8 > stackCap) {
        stackCap <<= 1;
        const next: Int32Array = new Int32Array(stackCap);
        next.set(stack);
        stack = next;
      }
      if (aLeaf) {
        stack[top++] = a;
        stack[top++] = bLeft;
        stack[top++] = a;
        stack[top++] = rightChild[b]!;
      } else if (bLeaf) {
        stack[top++] = aLeft;
        stack[top++] = b;
        stack[top++] = rightChild[a]!;
        stack[top++] = b;
      } else {
        const aRight: number = rightChild[a]!;
        const bRight: number = rightChild[b]!;
        stack[top++] = aLeft;
        stack[top++] = bLeft;
        stack[top++] = aRight;
        stack[top++] = bLeft;
        stack[top++] = aLeft;
        stack[top++] = bRight;
        stack[top++] = aRight;
        stack[top++] = bRight;
      }
    }
  }
}
