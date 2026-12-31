import type { IAutoMovieModelShapeLoft } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Select rows and knots from the same authored order for solids and drawings. */
export function loftOrdering({ sections, knots }: IAutoMovieModelShapeLoft.IOrder) {
  return {
    rows: sections && permutation(sections, 2),
    knots: knots && permutation(knots, 3),
  };
}

function permutation(keys: readonly IAutoMovieModelShapeLoft.IKey[], minimum: number) {
  const indices: number[] = [];
  for (const [i, { at, enabled = 1 }] of keys.entries()) {
    // A calculated position may have overflowed, and two infinities have no order.
    if (overflowsBinary64(at) || (enabled !== 0 && enabled !== 1))
      throw new RangeError("A loft order needs finite positions and conditions of zero or one");
    if (enabled) indices.push(i);
  }
  indices.sort((a, b) => keys[a]!.at - keys[b]!.at);
  let previous: number = -Infinity;
  let count: number = 0;
  for (const index of indices) {
    const at: number = keys[index]!.at;
    if (at === previous) continue;
    if (at > previous) {
      indices[count++] = index;
      previous = at;
    } else throw new RangeError("Loft positions must have a strict order after ties are removed");
  }
  indices.length = count;
  if (count < minimum)
    throw new RangeError("An ordered loft needs at least two sections and three knots");
  return <T>(items: readonly T[]): T[] => {
    if (items.length !== keys.length)
      throw new RangeError("A loft order needs one key per section or knot");
    return indices.map((i) => items[i]!);
  };
}
