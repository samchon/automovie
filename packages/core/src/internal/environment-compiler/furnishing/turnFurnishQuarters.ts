import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The turn by whole quarters about `+Y`, where one takes `+Z` to `+X`.
 *
 * @param quarters Any whole number.
 */
export function turnFurnishQuarters(quarters: number): IAutoMovieQuaternion {
  const [y, w] = HALVES[((quarters % 4) + 4) % 4]!;
  return { x: 0, y, z: 0, w };
}

/** Sine and cosine of half of each turn. */
const HALVES: readonly (readonly [number, number])[] = [
  [0, 1],
  [Math.SQRT1_2, Math.SQRT1_2],
  [1, 0],
  [-Math.SQRT1_2, Math.SQRT1_2],
];
