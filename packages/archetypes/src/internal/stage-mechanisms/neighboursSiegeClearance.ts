import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * Check rigid-transform representability at critical clocks and adjacent
 * inputs.
 */
export function neighboursSiegeClearance(
  angles: ReadonlySet<number>,
  first: number,
  last: number,
): readonly number[] {
  const result: Set<number> = new Set(angles);
  for (const angle of angles)
    for (const upper of [false, true]) {
      const neighbour: number = AutoMovieEngineMath.adjacentFloat64(
        angle,
        upper,
      );
      if (neighbour >= first && neighbour <= last) result.add(neighbour);
    }
  return [...result];
}
