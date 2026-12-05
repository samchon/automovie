import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { openCrateScenicContainerConstruction } from "./openCrateScenicContainerConstruction";

import { AutoMovieArchetypeMoldedCrate } from "../../props/AutoMovieArchetypeMoldedCrate";

/** Build a ribbed crate around a flat floor, with its bottom at Y zero. */
export function createMoldedCrateArchetype(
  params: AutoMovieArchetypeMoldedCrate.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMoldedCrate.Affordance,
  AutoMovieArchetypeMoldedCrate.Dimension
> {
  return openCrateScenicContainerConstruction(params, seed);
}
