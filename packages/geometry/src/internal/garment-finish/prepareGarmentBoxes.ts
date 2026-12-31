import { buildFastWindingBvh } from "../fast-winding/buildFastWindingBvh";

/**
 * Prepare a tree over boxes that move from pose to pose.
 *
 * The first boxes choose how the tree is divided. Later ones are fitted into the same tree.
 *
 * @returns The boxes, least corner before greatest, which the caller writes before `fit`, and
 *   `meet`, which writes every box that touches a given one in ascending order.
 */
export function prepareGarmentBoxes(count: number): {
  readonly boxes: Float64Array;
  readonly fit: () => void;
  readonly meet: (query: Float64Array, found: number[]) => void;
} {
  const boxes: Float64Array = new Float64Array(6 * count);
  let tree: ReturnType<typeof buildFastWindingBvh> | undefined;
  let bounds: Float64Array = new Float64Array(0);
  const stack: number[] = [];

  function fit(): void {
    if (tree === undefined) {
      tree = buildFastWindingBvh(count, boxes);
      bounds = new Float64Array(6 * tree.nodeCount);
    }
    // Every child follows its parent.
    for (let node: number = tree.nodeCount - 1; node >= 0; --node) {
      const at: number = 6 * node;
      const size: number = tree.count[node]!;
      if (size === 0) {
        const left: number = 6 * tree.left[node]!;
        const right: number = 6 * tree.right[node]!;
        for (let k: number = 0; k < 3; ++k) {
          bounds[at + k] = Math.min(bounds[left + k]!, bounds[right + k]!);
          bounds[at + 3 + k] = Math.max(bounds[left + 3 + k]!, bounds[right + 3 + k]!);
        }
        continue;
      }
      bounds.fill(Infinity, at, at + 3).fill(-Infinity, at + 3, at + 6);
      const start: number = tree.start[node]!;
      for (let i: number = start; i < start + size; ++i) {
        const box: number = 6 * tree.order[i]!;
        for (let k: number = 0; k < 3; ++k) {
          bounds[at + k] = Math.min(bounds[at + k]!, boxes[box + k]!);
          bounds[at + 3 + k] = Math.max(bounds[at + 3 + k]!, boxes[box + 3 + k]!);
        }
      }
    }
  }

  function meet(query: Float64Array, found: number[]): void {
    found.length = 0;
    if (tree === undefined) return;
    stack.push(0);
    while (stack.length) {
      const node: number = stack.pop()!;
      if (!touches(bounds, 6 * node, query)) continue;
      const size: number = tree.count[node]!;
      if (size === 0) {
        stack.push(tree.right[node]!, tree.left[node]!);
        continue;
      }
      const start: number = tree.start[node]!;
      for (let i: number = start; i < start + size; ++i) {
        const box: number = tree.order[i]!;
        if (touches(boxes, 6 * box, query)) found.push(box);
      }
    }
    // The division of the tree depends on the first pose, and the order of the answer must not.
    found.sort((a: number, b: number): number => a - b);
  }

  return { boxes, fit, meet };
}

function touches(boxes: Float64Array, at: number, query: Float64Array): boolean {
  return boxes[at]! <= query[3]! && boxes[at + 3]! >= query[0]! &&
    boxes[at + 1]! <= query[4]! && boxes[at + 4]! >= query[1]! &&
    boxes[at + 2]! <= query[5]! && boxes[at + 5]! >= query[2]!;
}
