/**
 * Put whole numbers back in place of their folded differences.
 *
 * @param words The folded differences in the bits of the array that the numbers fill.
 */
export function unfoldDifferences(
  words: Record<number, number> & { readonly length: number },
  size: number,
  stride: number,
): void {
  const width: number = size === 4 ? -1 : (1 << (8 * size)) - 1;
  for (let i: number = 0; i < words.length; ++i) {
    // The array may read the bits as a signed number.
    const folded: number = words[i]! & width;
    const difference: number = (folded >>> 1) ^ -(folded & 1);
    // The element cuts the sum to its width, as the difference was.
    words[i] = (i < stride ? 0 : words[i - stride]!) + difference;
  }
}
