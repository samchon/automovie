import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** A chest or a filing cabinet of equal drawers, each with a bar pull. */
export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  return AutoMovieArchetypeStorage.create(params, seed) as IAutoMovieModelDeclaration<
    AutoMovieArchetypeDrawerUnit.Affordance,
    AutoMovieArchetypeStorage.Dimension
  >;
}
