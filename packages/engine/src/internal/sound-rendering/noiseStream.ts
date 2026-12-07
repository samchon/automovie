import type { IAutoMovieRandom } from "@automovie/interface";

import { AutoMovieEngineRandom } from "../../random";

/*
 * The cue seed's pinned counter-based Philox stream (`createRandomImplementation`),
 * prepared once per mixed cue or event; this seed stream is not content
 * identity.
 */
export function noiseStream(seed: number): IAutoMovieRandom {
  return AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(String(seed), "noise"),
  );
}
