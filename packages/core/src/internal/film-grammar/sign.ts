import { AutoMovieCoreGrammarEpsilon } from "../../film/grammar/AutoMovieCoreGrammarEpsilon";
import type { ScreenSign } from "./ScreenSign";

/**
 * The sign of `value`, zero inside the `AutoMovieCoreGrammarEpsilon` dead band.
 */
export function sign(value: number): ScreenSign {
  return Math.abs(value) <= AutoMovieCoreGrammarEpsilon
    ? 0
    : value > 0
      ? 1
      : -1;
}
