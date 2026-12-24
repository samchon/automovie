import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Number the root and the coordinates of all bodies in one row: for each body its root
 * and then its coordinates.
 *
 * @returns The number of the root of each body, and behind them how many there are.
 */
export function numberUnknowns(
  { bodies }: IAutoMovieResolvedStaging,
): Int32Array {
  const roots: Int32Array = new Int32Array(bodies.length + 1);
  bodies.forEach(({ rig }, body: number): void => {
    roots[body + 1] = roots[body]! + 1 + rig.coordinates.length;
  });
  return roots;
}
