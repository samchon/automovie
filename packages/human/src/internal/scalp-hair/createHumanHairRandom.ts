import type { IHumanHairRandom } from "./IHumanHairRandom";

/**
 * Open one follicle's or one lock's own stream.
 *
 * A 32-bit xorshift, read by its top 24 bits. A stream of its own keeps every
 * other hair in place when one changes.
 *
 * @reference HumanGenProc crates/body-render/src/pages/head_hair.rs at 63a1591e (MIT), `Random`: the
 *   generator, ported.
 *
 * @param seed Nonzero 32-bit state.
 */
export function createHumanHairRandom(seed: number): IHumanHairRandom {
  let state: number = Math.max(1, seed >>> 0);

  function next(): number {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return (state >>> 8) / 16_777_216;
  }

  return {
    next,
    signed: (): number => 2 * next() - 1,
    key: (): number => state,
  };
}
