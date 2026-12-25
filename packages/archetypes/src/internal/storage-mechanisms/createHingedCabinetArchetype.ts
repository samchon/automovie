import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { createStorageArchetype } from "./createStorageArchetype";

/** A two-door wardrobe or a single-tier steel locker. */
export function createHingedCabinetArchetype(
  params: AutoMovieArchetypeHingedCabinet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  // Its form gives it no other contact than those of this door.
  return createStorageArchetype(params, seed) as IAutoMovieModelDeclaration<
    AutoMovieArchetypeHingedCabinet.Affordance,
    AutoMovieArchetypeStorage.Dimension
  >;
}
