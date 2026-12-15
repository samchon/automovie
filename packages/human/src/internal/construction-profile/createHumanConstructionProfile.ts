import type { IHumanConstructionProfile } from "./IHumanConstructionProfile";

/**
 * Create a fresh, zero-initialized opt-in construction profile record.
 *
 * Callers pass the returned record to `AutoMovieHumanF1.assemble`,
 * `constructionFrom`, `eyePieces`, `mouthPieces`, or
 * `constructHumanSkinArchiveInputs` only when diagnostic profiling is
 * requested. Leaving the profile omitted skips all timers and counters.
 */
export function createHumanConstructionProfile(): IHumanConstructionProfile {
  return {
    stages: [],
    phases: {},
    families: [],
    pieces: [],
    resolverReads: 0,
    resolverHits: 0,
    uniqueResolvers: 0,
    viewLoftsBuilt: 0,
    viewLoftsCached: 0,
    rootRegisterCalls: 0,
    rootRegisterCacheHits: 0,
    digitNailsBuilt: 0,
    digitNailsCacheHits: 0,
    eyeGlobesReflected: 0,
  };
}
