import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { platform } from "./BedConstruction";

import { AutoMovieArchetypePlatformBed } from "../../furniture/AutoMovieArchetypePlatformBed";

/** Build a platform bed with a mattress, base and headboard at `-Z`. */
export function createPlatformBedArchetype(
  params: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePlatformBed.Affordance,
  AutoMovieArchetypePlatformBed.Dimension
> {
  return platform(params.kind, params, seed);
}
