import type { IAutoMovieRandom } from "@automovie/interface";

/**
 * Dimensionless open-interval amplitude scale (`0.999999`, `-8.7e-6 dB`) that
 * keeps uniform noise from `stream.float(index) in [0, 1)` strictly inside the
 * open interval `(-1, 1)` so unscaled noise never trips strict `|x| > 1`
 * clipping detectors.
 */
const OPEN_UNIT_BOUND: number = 0.999999;

/**
 * Read one stateless signed noise sample in (-1, 1).
 *
 * @param stream The prepared noise stream.
 * @param index The sample index the stream is read at.
 * @returns The noise sample.
 */
export function seededNoise(stream: IAutoMovieRandom, index: number): number {
  return (2 * stream.float(index) - 1) * OPEN_UNIT_BOUND;
}
