/**
 * Divide the weight that the head and the jaw hold in a row between them.
 *
 * Every other influence stays. Where the row has no slot left for the second of the two, its
 * lightest other influence gives way, and the head takes its weight.
 *
 * @param head Head palette index.
 * @param jaw Jaw palette index.
 * @param indices Palette entries per vertex, `stride` of them, rewritten in place.
 * @param weights Their weights, rewritten in place.
 * @returns The writer, which takes a vertex and the jaw's weight and gives the stored one.
 */
export function prepareHumanJawRedistribution(
  head: number,
  jaw: number,
  indices: number[],
  weights: number[],
  stride: number = 4,
): (vertex: number, share: number) => number {
  return (vertex: number, share: number): number => {
    let fixed: number = -1;
    let moving: number = -1;
    let empty: number = -1;
    let lightest: number = -1;
    let merged: boolean = false;
    const start: number = stride * vertex;
    for (let k: number = start; k < start + stride; ++k) {
      if (weights[k] === 0) {
        if (empty < 0) empty = k;
        continue;
      }
      const bone: number = indices[k]!;
      if (bone !== head && bone !== jaw) {
        if (lightest < 0 || weights[k]! <= weights[lightest]!) lightest = k;
        continue;
      }
      const slot: number = bone === head ? fixed : moving;
      if (slot >= 0) {
        // A padded primary slot may carry the normalization remainder.
        weights[slot]! += weights[k]!;
        merged = true;
        weights[k] = 0;
        if (empty < 0) empty = k;
      } else if (bone === head) fixed = k;
      else moving = k;
    }
    const prior: number = moving < 0 ? 0 : weights[moving]!;
    const total: number = prior + (fixed < 0 ? 0 : weights[fixed]!);
    const value: number = Math.max(0, Math.min(share, total));
    if (value !== prior) {
      const freed: number = empty < 0 && (fixed < 0 || moving < 0)
        ? weights[lightest]!
        : 0;
      if (fixed < 0) fixed = empty < 0 ? lightest : empty;
      if (moving < 0) moving = empty < 0 ? lightest : empty;
      const first: number = Math.min(fixed, moving);
      const last: number = Math.max(fixed, moving);
      const remaining: number = total + freed - value;
      const heavy: boolean = value > remaining;
      indices[first] = heavy ? jaw : head;
      indices[last] = heavy ? head : jaw;
      weights[first] = heavy ? value : remaining;
      weights[last] = heavy ? remaining : value;
    } else if (!merged) return prior;
    // Keep the influences in descending order, including the neck.
    for (let k: number = start + 1; k < start + stride; ++k) {
      const weight: number = weights[k]!;
      if (weight <= weights[k - 1]!) continue;
      const bone: number = indices[k]!;
      let j: number = k;
      do {
        weights[j] = weights[j - 1]!;
        indices[j] = indices[j - 1]!;
        --j;
      } while (j > start && weight > weights[j - 1]!);
      weights[j] = weight;
      indices[j] = bone;
    }
    return value;
  };
}
