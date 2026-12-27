import type { IHumanSkinSprings } from "./IHumanSkinSprings";

/** Pair shared springs in their first traversal order for every round of a patch. */
export function prepareHumanSkinEdges(
  { from, to }: IHumanSkinSprings,
  length: number,
): {
  pairs: Int32Array;
  slots: Int32Array;
  diagonal: Float64Array;
  residual: Float64Array;
  step: Float64Array;
  image: Float64Array;
  strengths: Float64Array;
} {
  const edges: Map<number, number> = new Map();
  const ends: number[] = [];
  const slots: Int32Array = new Int32Array(from.length).fill(-1);
  for (let s: number = 0; s < from.length; ++s) {
    const a: number = from[s]!;
    const b: number = to[s]!;
    if (a < 0 || b < 0) continue;
    const low: number = Math.min(a, b);
    const high: number = Math.max(a, b);
    const key: number = low * length + high;
    const slot: number | undefined = edges.get(key);
    if (slot !== undefined) slots[s] = slot;
    else {
      slots[s] = edges.size;
      edges.set(key, edges.size);
      ends.push(3 * low, 3 * high);
    }
  }
  // A patch solves its rounds in sequence. Only the edge pairs survive
  // unchanged. The same storage takes the new pulls and weights each time.
  return {
    pairs: Int32Array.from(ends),
    slots,
    diagonal: new Float64Array(length),
    residual: new Float64Array(length),
    step: new Float64Array(length),
    image: new Float64Array(length),
    strengths: new Float64Array(edges.size),
  };
}
