import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

/** Every source a retained world-root cue may cite. */
export const WORLD_ROOT_CUE_SOURCES: ReadonlySet<string> = new Set([
  "collisionSolver",
  "scriptedCue",
  "sampledProximity",
  "impactOutput",
] satisfies IAutoMovieRetainedWorldRootComparison.ICue["source"][]);
