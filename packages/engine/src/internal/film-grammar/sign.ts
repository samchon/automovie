import { AutoMovieEngineGrammarEpsilon } from "../../film/AutoMovieEngineGrammarEpsilon";
import type { ScreenSign } from "./ScreenSign";

/**
 * The sign of `value`, zero inside the `AutoMovieEngineGrammarEpsilon` dead band.
 */
export function sign(value: number): ScreenSign {
  return Math.abs(value) <= AutoMovieEngineGrammarEpsilon
    ? 0
    : value > 0
      ? 1
      : -1;
}
