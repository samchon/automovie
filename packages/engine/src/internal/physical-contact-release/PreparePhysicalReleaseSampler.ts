import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";

/** Bind a receipt sampler by the id of a body that declares contact release. */
export type PreparePhysicalReleaseSampler = (
  body: string,
) => ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget> | undefined;
