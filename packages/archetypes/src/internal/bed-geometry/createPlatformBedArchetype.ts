import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { platformBedConstruction } from "./platformBedConstruction";

import type { AutoMovieArchetypePlatformBed } from "../../furniture/AutoMovieArchetypePlatformBed";

/** Build a platform bed with a mattress, base and headboard at `-Z`. */
export function createPlatformBedArchetype(
  params: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePlatformBed.Affordance,
  AutoMovieArchetypePlatformBed.Dimension
> {
  return platformBedConstruction(params.kind, params, seed);
}
