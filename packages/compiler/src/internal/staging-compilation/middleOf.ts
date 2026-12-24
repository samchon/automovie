import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingBound,
} from "@automovie/interface";

/** The middle of two fixed borders, or the only one, or `null` when none is a fixed number. */
export function middleOf(
  { least, most }: AutoMovieResolvedNumbers<IAutoMovieStagingBound>,
): number | null {
  const low: number | null = typeof least === "number" ? least : null;
  const high: number | null = typeof most === "number" ? most : null;
  if (low !== null && high !== null) return (low + high) / 2;
  return low ?? high;
}
