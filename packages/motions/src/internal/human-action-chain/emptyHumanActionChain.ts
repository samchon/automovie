import type { IAutoMovieCompositionSequence } from "@automovie/interface";

/** Start a sequence with its own parts array. */
export function emptyHumanActionChain(): IAutoMovieCompositionSequence {
  return { type: "sequence", parts: [] };
}
