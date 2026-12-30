import { countSteps } from "./countSteps";

/**
 * Write successive differences directly into little-endian byte planes.
 *
 * Walk one component at a time so even an incomplete last tuple needs only
 * one preceding word. Each difference wraps at the word width. Its sign
 * moves to the lowest bit.
 *
 * @reference [Blosc](https://github.com/Blosc/c-blosc/blob/main/blosc/shuffle-generic.h)
 *   places bytes of equal significance one element count apart.
 * @returns Null if a step count would change a value.
 */
export function foldDifferences(
  words: ArrayLike<number>,
  size: 1 | 2 | 4,
  stride: number,
  steps?: number,
  single: boolean = false,
): Uint8Array<ArrayBuffer> | null {
  const { length } = words;
  const planes: Uint8Array<ArrayBuffer> = new Uint8Array(length * size);
  const unused: number = 32 - 8 * size;
  let at: number = 0;
  for (let first: number = 0; first < Math.min(stride, length); ++first) {
    let before: number = 0;
    for (let i: number = first; i < length; i += stride, ++at) {
      const value: number = words[i]!;
      const word: number | null =
        steps === undefined ? value : countSteps(value, steps, single);
      if (word === null) return null;
      const difference: number = ((word - before) << unused) >> unused;
      before = word;
      const folded: number = (difference << 1) ^ (difference >> 31);
      planes[at] = folded;
      if (size >= 2) planes[at + length] = folded >>> 8;
      if (size === 4) {
        planes[at + 2 * length] = folded >>> 16;
        planes[at + 3 * length] = folded >>> 24;
      }
    }
  }
  return planes;
}
