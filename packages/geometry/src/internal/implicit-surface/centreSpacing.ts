import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * The mean distance from each of some points to the nearest other one.
 *
 * @param centres Points, `[x, y, z, ...]`.
 */
export function centreSpacing(centres: readonly number[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < centres.length; i += 3) {
    let least: number = Infinity;
    for (let j: number = 0; j < centres.length; j += 3)
      if (j !== i)
        least = Math.min(
          least,
          hypotBinary64(
            centres[i]! - centres[j]!,
            centres[i + 1]! - centres[j + 1]!,
            centres[i + 2]! - centres[j + 2]!,
          ),
        );
    sum += least;
  }
  return (3 * sum) / centres.length;
}
