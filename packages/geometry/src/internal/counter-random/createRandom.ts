import type { IAutoMovieRandom } from "@automovie/interface";

import { deriveSeed } from "./deriveSeed";
import { philox4x32 } from "./philox4x32";

/**
 * Create a deterministic stream from sixteen hexadecimal seed digits.
 *
 * Read any nonnegative safe integer index in any order. The block gives four
 * unsigned words, uint32 gives its first word and float uses its first two
 * words for a result in [0, 1). The stream stores the seed in lowercase and
 * derives child streams from that text and the supplied ordered IDs.
 */
export function createRandom(seed: string): IAutoMovieRandom {
  const key: [number, number] = [
    parseInt(seed.slice(8), 16) >>> 0,
    parseInt(seed.slice(0, 8), 16) >>> 0,
  ];
  function block(index: number): [number, number, number, number] {
    return philox4x32(
      [index >>> 0, Math.floor(index / 0x100000000) >>> 0, 0, 0],
      key,
    );
  }
  return {
    seed: seed.toLowerCase(),
    block,
    uint32: (index: number): number => block(index)[0],
    float: (index: number): number => {
      // 53 random bits: 27 from the first word and 26 from the second.
      const [a, b]: [number, number, number, number] = block(index);
      return ((a >>> 5) * 67108864 + (b >>> 6)) / 9007199254740992;
    },
    stream: (...ids: string[]): IAutoMovieRandom =>
      createRandom(deriveSeed(seed.toLowerCase(), ...ids)),
  };
}
