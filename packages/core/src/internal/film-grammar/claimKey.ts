import { AutoMovieGrammarStyleIntent } from "@automovie/interface";

/**
 * Shot and intent as one lookup key.
 *
 * Separated by a character no declared intent carries, so two distinct claims
 * cannot collide however a shot happens to be named.
 */
export function claimKey(
  shot: string,
  intent: AutoMovieGrammarStyleIntent,
): string {
  return `${shot}|${intent}`;
}
