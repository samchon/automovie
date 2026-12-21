import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { COPLANAR_AXIS_GAP } from "./COPLANAR_AXIS_GAP";

/**
 * Visit candidate crossings and facing pairs, each unordered pair once.
 *
 * Beyond the coplanar gap a pair can only face. Bound the dot product of
 * the nodes' winding normals from below to discard directions that cannot
 * oppose one another. A positive margin needs one XYZ normal per triangle.
 *
 * Bullet's `btDbvt::collideTT` walks a tree against itself: a node paired with
 * itself descends to its children paired with themselves and with each other,
 * and two distinct nodes descend while their boxes meet, splitting each one
 * that is internal. A leaf paired with itself visits its own triangles pair by
 * pair, which Bullet's single-object leaves never hold.
 * https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/src/BulletCollision/BroadphaseCollision/btDbvt.h#L822-L880
 * (zlib)
 */
export function visitMeshSelfPairs(
  tree: Pick<IRayHierarchy, "leftChild" | "rightChild" | "first" | "span" | "order">,
  box: Float64Array,
  margin: number,
  visit: (triangle: number, other: number) => void,
  normals: Float64Array,
  outNormalBounds?: Float64Array,
): void {
  const { leftChild, rightChild, first, span, order } = tree;
  const nodeCount: number = leftChild.length;
  if (nodeCount === 0) return;
  const useNormalBounds: boolean = margin > COPLANAR_AXIS_GAP;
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
        bounds[at + 1] = bounds[l + 1]! < bounds[r + 1]! ? bounds[l + 1]! : bounds[r + 1]!;
        bounds[at + 2] = bounds[l + 2]! < bounds[r + 2]! ? bounds[l + 2]! : bounds[r + 2]!;
        bounds[at + 3] = bounds[l + 3]! > bounds[r + 3]! ? bounds[l + 3]! : bounds[r + 3]!;
        bounds[at + 4] = bounds[l + 4]! > bounds[r + 4]! ? bounds[l + 4]! : bounds[r + 4]!;
        bounds[at + 5] = bounds[l + 5]! > bounds[r + 5]! ? bounds[l + 5]! : bounds[r + 5]!;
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
  function meet(a: number, b: number): boolean {
    const p: number = 6 * a;
    const q: number = 6 * b;
    const ax0: number = box[p]!;
    const ax1: number = box[p + 3]!;
    const bx0: number = box[q]!;
    const bx1: number = box[q + 3]!;
    if (ax0 - margin > bx1 || bx0 - margin > ax1) return false;
    const ay0: number = box[p + 1]!;
    const ay1: number = box[p + 4]!;
    const by0: number = box[q + 1]!;
    const by1: number = box[q + 4]!;
    if (ay0 - margin > by1 || by0 - margin > ay1) return false;
    const az0: number = box[p + 2]!;
    const az1: number = box[p + 5]!;
    const bz0: number = box[q + 2]!;
    const bz1: number = box[q + 5]!;
    if (az0 - margin > bz1 || bz0 - margin > az1) return false;
    if (
      ax0 - COPLANAR_AXIS_GAP <= bx1 &&
      bx0 - COPLANAR_AXIS_GAP <= ax1 &&
      ay0 - COPLANAR_AXIS_GAP <= by1 &&
      by0 - COPLANAR_AXIS_GAP <= ay1 &&
      az0 - COPLANAR_AXIS_GAP <= bz1 &&
      bz0 - COPLANAR_AXIS_GAP <= az1
    )
      return true;
    // PBRT v4 Interval::operator* uses the four endpoint products.
    // Here the predicate uses the same floating operations and axis order
    // as the bound, so monotonic rounding preserves the lower bound.
    // https://github.com/mmp/pbrt-v4/blob/20e41fd83789f12550e2c31b2047898c9e20e46c/src/pbrt/util/math.h#L825-L833
    let least: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const al: number = bounds[p + axis]!;
      const ah: number = bounds[p + 3 + axis]!;
      const bl: number = bounds[q + axis]!;
      const bh: number = bounds[q + 3 + axis]!;
      least += Math.min(al * bl, ah * bl, al * bh, ah * bh);
    }
    return least < 0;
  }
  let stackCap: number = 256;
  let stack: Int32Array = new Int32Array(stackCap);
  stack[0] = 0;
  stack[1] = 0;
  let top: number = 2;
  while (top !== 0) {
    const b: number = stack[--top]!;
    const a: number = stack[--top]!;
    const aLeft: number = leftChild[a]!;
    const bLeft: number = leftChild[b]!;
    const aLeaf: boolean = aLeft < 0;
    const bLeaf: boolean = bLeft < 0;
    if (a === b) {
      if (aLeaf) {
        const end: number = first[a]! + span[a]!;
        for (let i: number = first[a]!; i < end; ++i)
          for (let j: number = i + 1; j < end; ++j) visit(order[i]!, order[j]!);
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
          visit(order[i]!, order[j]!);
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
