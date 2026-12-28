import { partitionMeshOrdinals } from "../spatial-search/partitionMeshOrdinals";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import { SURFACE_GAP_LEAF } from "./SURFACE_GAP_LEAF";

/**
 * Build a tree of boxes over the parts of a surface, each half with as many parts as the
 * other along the longest side of its box.
 *
 * @param boxes The least and the greatest corner of each part, six numbers each.
 * @returns The nodes as {@link ISurfaceGapBody} lists them, and the parts in the order of the leaves.
 */
export function buildSurfaceGapNodes(
  boxes: Float64Array,
): Pick<ISurfaceGapBody, "nodes" | "skips"> & { readonly order: Int32Array } {
  const parts: number = boxes.length / 6;
  const order: Int32Array = Int32Array.from(
    { length: parts },
    (_, part) => part,
  );
  const nodes: number[] = [];
  const skips: number[] = [];
  split(0, parts);
  return { nodes: Float64Array.from(nodes), skips: Int32Array.from(skips), order };

  function split(from: number, to: number): void {
    const node: number = nodes.length;
    const box: [number, number, number, number, number, number] = [
      Infinity,
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
      -Infinity,
    ];
    for (let place: number = from; place < to; ++place)
      for (const axis of [0, 1, 2] as const) {
        box[axis] = Math.min(box[axis], boxes[6 * order[place]! + axis]!);
        box[axis +
          3] =
          Math.max(box[axis + 3]!, boxes[6 * order[place]! + 3 + axis]!);
      }
    nodes.push(...box, from, to - from);
    const own: number = skips.push(node / 8 + 1) - 1;
    if (to - from <= SURFACE_GAP_LEAF) return;
    let longest: number = 0;
    for (let axis: number = 1; axis < 3; ++axis)
      if (box[axis +
        3]! - box[axis]! > box[longest +
        3]! - box[longest]!)
        longest = axis;
    const middle: number = (from + to) >> 1;
    partitionMeshOrdinals(
      order,
      middle,
      from,
      to - 1,
      (a, b) => across(a, longest) - across(b, longest) || a - b,
    );
    split(from, middle);
    nodes[node + 6] = nodes.length / 8;
    nodes[node + 7] = 0;
    split(middle, to);
    skips[own] = nodes.length / 8;
  }

  function across(part: number, axis: number): number {
    return boxes[6 * part + axis]! + boxes[6 * part + 3 + axis]!;
  }
}
