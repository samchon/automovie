import type { IAutoMovieRandom } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { createRandom } from "../counter-random/createRandom";
import { admitNoiseOctaves } from "./admitNoiseOctaves";

/**
 * Prepare the readers of fractal noise, one for each octave.
 *
 * The first octave keeps the seed, and every finer one draws from its own child
 * stream. `total` is the sum of the octaves' amplitudes and `finest` the
 * frequency of the last.
 */
export function prepareNoiseOctaves<Reader>(
  seed: string,
  octaves: number,
  roughness: number,
  create: (seed: string) => Reader,
): {
  readonly layers: readonly Reader[];
  readonly total: number;
  readonly finest: number;
} {
  admitNoiseOctaves(octaves, roughness);
  const base: IAutoMovieRandom = createRandom(seed);
  const layers: Reader[] = [];
  let total: number = 0;
  for (let o: number = 0, amplitude: number = 1; o < octaves; ++o) {
    layers.push(
      create(o === 0 ? base.seed : base.stream("octave", String(o)).seed),
    );
    total += amplitude;
    amplitude *= roughness;
  }
  return { layers, total, finest: powBinary64(2, octaves - 1) };
}
