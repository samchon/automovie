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
  // A patch contributes at most one distinct pair per spring. Keep the
  // index at most half full, with zero denoting an empty slot. Store only
  // the pair number: the exact endpoints already live in drawing order.
  let capacity = 1;
  while (capacity < 2 * from.length) capacity *= 2;
  const mask = capacity - 1;
  const table = new Int32Array(capacity);
  const ends = new Int32Array(2 * from.length);
  const slots = new Int32Array(from.length);
  let count = 0;
  for (let s = 0; s < from.length; ++s) {
    const a = from[s]!;
    const b = to[s]!;
    if (a < 0 || b < 0) {
      slots[s] = -1;
      continue;
    }
    const low = 3 * Math.min(a, b);
    const high = 3 * Math.max(a, b);
    // Multiplicative hashing spreads adjacent rows of the same fan.
    let at = (Math.imul(low, 0x9e3779b1) + high) & mask;
    for (;;) {
      const slot = table[at]! - 1;
      if (slot < 0) {
        ends[2 * count] = low;
        ends[2 * count + 1] = high;
        slots[s] = count;
        table[at] = ++count;
        break;
      }
      if (ends[2 * slot] === low && ends[2 * slot + 1] === high) {
        slots[s] = slot;
        break;
      }
      at = (at + 1) & mask;
    }
  }
  // A patch solves its rounds in sequence. Only the edge pairs survive
  // unchanged. The same storage takes the new pulls and weights each time.
  return {
    pairs: ends.subarray(0, 2 * count),
    slots,
    diagonal: new Float64Array(length),
    residual: new Float64Array(length),
    step: new Float64Array(length),
    image: new Float64Array(length),
    strengths: new Float64Array(count),
  };
}
