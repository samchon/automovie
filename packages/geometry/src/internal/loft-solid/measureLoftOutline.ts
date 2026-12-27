import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Length of a closed sketch up to each of its points and once round, along its
 * chords. Points that meet still stand a billionth of the whole length apart,
 * so every interval has a width. A sketch of a single place has no length.
 */
export function measureLoftOutline(
  row: readonly AutoMovieVector3Tuple[],
): number[] {
  const m: number = row.length;
  const lengths: number[] = [0];
  row.forEach(([x, y, z], j) => {
    const next: AutoMovieVector3Tuple = row[(j + 1) % m]!;
    lengths.push(
      lengths[j]! + hypotBinary64(x - next[0], y - next[1], z - next[2]),
    );
  });
  const whole: number = lengths[m]!;
  if (whole > 0) for (let j = 1; j <= m; ++j)
    lengths[j] = Math.max(lengths[j]!, lengths[j - 1]! + 1e-9 * whole);
  return lengths;
}
