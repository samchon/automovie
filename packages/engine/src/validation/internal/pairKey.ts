import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";

/*
 * Encode an unordered pair without ambiguity from path punctuation.
 */
export function pairKey(first: string, second: string): string {
  return JSON.stringify(
    AutoMovieEngineText.compareCodeUnits(first, second) < 0
      ? [first, second]
      : [second, first],
  );
}
