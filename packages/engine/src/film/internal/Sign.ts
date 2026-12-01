import { AutoMovieEngineGrammarEpsilon } from "../AutoMovieEngineGrammarEpsilon";
import type { Sign } from "./Sign";

/*
 * The sign of `value`, zero inside the `AutoMovieEngineGrammarEpsilon` dead band.
 */
export function sign(value: number): Sign {
  return Math.abs(value) <= AutoMovieEngineGrammarEpsilon ? 0 : value > 0 ? 1 : -1;
}
