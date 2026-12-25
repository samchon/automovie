/**
 * Numbers from zero up to one of the patterns that the skin, the lips and the eyes take
 * from their source: a linear congruence over 32 bits.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the generator of its images
 *
 * @param seed Pattern, an unsigned 32-bit integer.
 */
export function streamHumanPattern(seed: number): () => number {
  let state: number = seed >>> 0;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
