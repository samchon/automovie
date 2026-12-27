import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

/**
 * Visit each pair of triangles of two trees whose boxes come within a distance of each other.
 *
 * Both trees are walked together. A pair of nodes whose boxes lie farther apart along one axis
 * is left out with all below it, and otherwise the wider one that has children is opened.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 6.3.2, descending the larger volume
 *
 * @param reach How far apart two boxes may lie along each axis. Zero visits those that meet.
 * @param visit Takes the places of both triangles in the order of their trees, and returns
 *   whether the walk goes on.
 * @returns Whether every such pair was visited.
 */
export function visitRayHierarchyPairs(
  first: IRayHierarchy,
  second: IRayHierarchy,
  reach: number,
  visit: (one: number, other: number) => boolean,
): boolean {
  if (first.order.length === 0 || second.order.length === 0) return true;
  let stack: Int32Array = new Int32Array(128);
  let top: number = 0;
  function open(a: number, b: number): void {
    if (top === stack.length) {
      const longer: Int32Array = new Int32Array(2 * top);
      longer.set(stack);
      stack = longer;
    }
    stack[top] = a;
    stack[top + 1] = b;
    top += 2;
  }
  open(0, 0);
  while (top > 0) {
    top -= 2;
    const a: number = stack[top]!;
    const b: number = stack[top + 1]!;
    if (areBoxesApart(first.box, 6 * a, second.box, 6 * b, reach)) continue;
    const left: number = first.leftChild[a]!;
    const other: number = second.leftChild[b]!;
    if (
      left >= 0 &&
      (other < 0 || widthOf(first.box, 6 * a) >= widthOf(second.box, 6 * b))
    ) {
      open(first.rightChild[a]!, b);
      open(left, b);
      continue;
    }
    if (other >= 0) {
      open(a, second.rightChild[b]!);
      open(a, other);
      continue;
    }
    const endA: number = first.first[a]! + first.span[a]!;
    const endB: number = second.first[b]! + second.span[b]!;
    for (let k: number = first.first[a]!; k < endA; ++k)
      for (let l: number = second.first[b]!; l < endB; ++l)
        if (
          !areTrianglesApart(first.corner, 9 * k, second.corner, 9 * l, reach) &&
          !visit(k, l)
        )
          return false;
  }
  return true;
}

function areBoxesApart(
  a: Float64Array,
  at: number,
  b: Float64Array,
  bt: number,
  reach: number,
): boolean {
  for (let axis: number = 0; axis < 3; ++axis)
    if (
      a[at + axis]! - b[bt + axis + 3]! > reach ||
      b[bt + axis]! - a[at + axis + 3]! > reach
    )
      return true;
  return false;
}

/** The same of the boxes of two triangles, whose corners stand in rows of nine. */
function areTrianglesApart(
  a: Float64Array,
  at: number,
  b: Float64Array,
  bt: number,
  reach: number,
): boolean {
  for (let axis: number = 0; axis < 3; ++axis) {
    const i: number = at + axis;
    const j: number = bt + axis;
    if (
      Math.min(a[i]!, a[i + 3]!, a[i + 6]!) - Math.max(b[j]!, b[j + 3]!, b[j + 6]!) > reach ||
      Math.min(b[j]!, b[j + 3]!, b[j + 6]!) - Math.max(a[i]!, a[i + 3]!, a[i + 6]!) > reach
    )
      return true;
  }
  return false;
}

/** The longest side of a box. */
function widthOf(box: Float64Array, at: number): number {
  return Math.max(
    box[at + 3]! - box[at]!,
    box[at + 4]! - box[at + 1]!,
    box[at + 5]! - box[at + 2]!,
  );
}
