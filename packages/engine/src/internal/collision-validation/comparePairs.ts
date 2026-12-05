import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";

/**
 * Order pairs by their stable first and second paths.
 */
export function comparePairs(
  a: { first: string; second: string },
  b: { first: string; second: string },
): number {
  return (
    AutoMovieEngineText.compareCodeUnits(a.first, b.first) ||
    AutoMovieEngineText.compareCodeUnits(a.second, b.second)
  );
}
