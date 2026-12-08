import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

/** Every kind a retained world-root cue may state. */
export const WORLD_ROOT_CUE_KINDS: ReadonlySet<string> = new Set([
  "contact",
  "hit",
  "grab",
  "release",
  "attach",
  "detach",
  "fall",
] satisfies IAutoMovieRetainedWorldRootComparison.ICue["kind"][]);
