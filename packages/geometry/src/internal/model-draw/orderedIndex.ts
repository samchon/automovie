/** Original position at one ascending rank, with earlier positions first on ties. */
export function orderedIndex(
  keys: readonly (number | { readonly value: number })[],
  rank: number,
): number | undefined {
  if (!Number.isSafeInteger(rank) || rank < 0 || rank >= keys.length) return undefined;
  function value(at: number): number {
    const key = keys[at]!;
    return typeof key === "number" ? key : key.value;
  }
  if (rank === 0 || rank === keys.length - 1) {
    let best: number = 0;
    for (let i: number = 1; i < keys.length; ++i)
      if (rank === 0 ? value(i) < value(best) : value(i) >= value(best)) best = i;
    return best;
  }

  // Only permute original positions. The ordinal makes every comparison
  // strict, even among identical keys at a partition boundary.
  const order = keys.map((_, i) => i);
  return select(0, order.length - 1, rank, 2 * order.length);

  function before(a: number, b: number): boolean {
    const x = value(a), y = value(b);
    return x < y || (x === y && a < b);
  }

  function swap(a: number, b: number): void {
    const at = order[a]!;
    order[a] = order[b]!;
    order[b] = at;
  }

  function select(low: number, high: number, target: number, budget: number): number {
    while (low < high) {
      const size = high - low + 1;
      // Balanced midpoint partitions scan fewer than twice the population.
      // If they exceed that work, use medians of five. At least three of
      // every five entries in half the complete groups can then be discarded.
      let pivot: number;
      if (size <= budget) {
        budget -= size;
        pivot = low + Math.floor(size / 2);
      } else {
        budget = 0;
        let end = low;
        for (let start = low; start <= high; start += 5) {
          const stop = Math.min(start + 5, high + 1);
          for (let i = start + 1; i < stop; ++i)
            for (let j = i; j > start && before(order[j]!, order[j - 1]!); --j)
              swap(j, j - 1);
          swap(end++, start + Math.floor((stop - start) / 2));
        }
        pivot = low + Math.floor((end - low) / 2);
        select(low, end - 1, pivot, 0);
      }
      swap(pivot, high);
      let next = low;
      for (let i = low; i < high; ++i)
        if (before(order[i]!, order[high]!)) swap(next++, i);
      swap(next, high);
      if (next === target) return order[next]!;
      if (next < target) low = next + 1;
      else high = next - 1;
    }
    return order[low]!;
  }
}
