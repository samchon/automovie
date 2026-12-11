import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

/**
 * Visit every pair of distinct triangles whose leaves' boxes come within
 * `margin` of each other, each unordered pair once.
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
): void {
  const { leftChild, rightChild, first, span, order } = tree;
  if (leftChild.length === 0) return;
  function meet(a: number, b: number): boolean {
    const p: number = 6 * a;
    const q: number = 6 * b;
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        box[p + axis]! - margin > box[q + 3 + axis]! ||
        box[q + axis]! - margin > box[p + 3 + axis]!
      )
        return false;
    return true;
  }
  const stack: number[] = [0, 0];
  while (stack.length !== 0) {
    const b: number = stack.pop()!;
    const a: number = stack.pop()!;
    const aLeaf: boolean = leftChild[a]! < 0;
    const bLeaf: boolean = leftChild[b]! < 0;
    if (a === b) {
      if (aLeaf) {
        const end: number = first[a]! + span[a]!;
        for (let i: number = first[a]!; i < end; ++i)
          for (let j: number = i + 1; j < end; ++j) visit(order[i]!, order[j]!);
      } else {
        const l: number = leftChild[a]!;
        const r: number = rightChild[a]!;
        stack.push(l, l, r, r, l, r);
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
    } else if (aLeaf) stack.push(a, leftChild[b]!, a, rightChild[b]!);
    else if (bLeaf) stack.push(leftChild[a]!, b, rightChild[a]!, b);
    else
      stack.push(
        leftChild[a]!,
        leftChild[b]!,
        rightChild[a]!,
        leftChild[b]!,
        leftChild[a]!,
        rightChild[b]!,
        rightChild[a]!,
        rightChild[b]!,
      );
  }
}
