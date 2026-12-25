import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { createStorageArchetype } from "./createStorageArchetype";

/** A chest or a filing cabinet of equal drawers, each with a bar pull. */
export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  // Its form gives it no other contact than those of this door.
  return createStorageArchetype(params, seed) as IAutoMovieModelDeclaration<
    AutoMovieArchetypeDrawerUnit.Affordance,
    AutoMovieArchetypeStorage.Dimension
  >;
}
