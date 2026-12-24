/**
 * Replace whole numbers by the difference from the same one of the neighbour before.
 *
 * The difference goes round at the width of the element, and its sign moves to the
 * lowest bit, so that a small step to either side is a small number.
 */
export function foldDifferences(
  words: ArrayLike<number>,
  size: 1 | 2 | 4,
  stride: number,
): Uint8Array | Uint16Array | Uint32Array {
  const { length } = words;
  const folded: Uint8Array | Uint16Array | Uint32Array =
    size === 1
      ? new Uint8Array(length)
      : size === 2
        ? new Uint16Array(length)
        : new Uint32Array(length);
  const unused: number = 32 - 8 * size;
  for (let i: number = 0; i < length; ++i) {
    const before: number = i < stride ? 0 : words[i - stride]!;
    const difference: number = ((words[i]! - before) << unused) >> unused;
    folded[i] = (difference << 1) ^ (difference >> 31);
  }
  return folded;
}
