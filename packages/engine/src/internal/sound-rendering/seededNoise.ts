import type { IAutoMovieRandom } from "@automovie/interface";

/*
 * One stateless signed noise sample in (-1, 1): the prepared stream read at the
 * sample index.
 */
export function seededNoise(stream: IAutoMovieRandom, index: number): number {
  return (2 * stream.float(index) - 1) * 0.999999;
}
