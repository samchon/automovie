import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHingedCabinet } from "../../models/furniture/AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** A two-door wardrobe or a single-tier steel locker. */
export function createHingedCabinetArchetype(
  params: AutoMovieArchetypeHingedCabinet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  return AutoMovieArchetypeStorage.create(params, seed) as IAutoMovieModelDeclaration<
    AutoMovieArchetypeHingedCabinet.Affordance,
    AutoMovieArchetypeStorage.Dimension
  >;
}
