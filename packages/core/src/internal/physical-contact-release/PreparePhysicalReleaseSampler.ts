import type { AutoMovieCorePhysicalTracking } from "../../physics/AutoMovieCorePhysicalTracking";

/** Bind a receipt sampler by the id of a body that declares contact release. */
export type PreparePhysicalReleaseSampler = (
  body: string,
) => ReturnType<typeof AutoMovieCorePhysicalTracking.prepareSampleTarget> | undefined;
