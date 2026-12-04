import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { platform } from "./BedConstruction";

import { AutoMovieArchetypePlatformBed } from "../../furniture/AutoMovieArchetypePlatformBed";

export function createPlatformBedArchetype(
  params: AutoMovieArchetypePlatformBed.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePlatformBed.Affordance,
  AutoMovieArchetypePlatformBed.Dimension
> {
  return platform(params.kind, params, seed);
}
