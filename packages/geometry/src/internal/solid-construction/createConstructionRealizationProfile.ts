import type { IRealizationFamilyProfile } from "./IRealizationFamilyProfile";
import type { IRealizationPhaseProfile } from "./IRealizationPhaseProfile";
import type { IRealizationProfile } from "./IRealizationProfile";

/**
 * Create a fresh, zero-initialized opt-in realization profile record.
 *
 * Pass the returned record in `AutoMovieGeometryConstruction.realize` props only
 * when diagnostic timing and operation counts are requested. Omitting it skips
 * all timers, stack frames, and counter updates.
 */
export function createConstructionRealizationProfile(): IRealizationProfile {
  return {
    totalMs: 0,
    phases: Object.create(null) as Record<string, IRealizationPhaseProfile>,
    families: Object.create(null) as Record<string, IRealizationFamilyProfile>,
    counters: {
      faces: 0,
      loftsCreated: 0,
      loftsReused: 0,
      merges: 0,
      diffs: 0,
      trims: 0,
      ports: 0,
      contactPorts: 0,
      splits: 0,
      continuations: 0,
      profiles: 0,
      seedCalls: 0,
      traceCalls: 0,
      railExplainCalls: 0,
      railExplainCacheHits: 0,
      ribbonCalls: 0,
      normalCheckCalls: 0,
      normalCheckRailCalls: 0,
      normalCheckRibbonCalls: 0,
      clampSteps: 0,
      mergeReverseChecks: 0,
      mergeReverseRetries: 0,
      gridFacesResampled: 0,
      meshFacesDrawn: 0,
      meshPlanTriangulateCalls: 0,
      fairRegions: 0,
      fairVerticesMoved: 0,
      verticesTotal: 0,
      trianglesTotal: 0,
    },
  };
}
