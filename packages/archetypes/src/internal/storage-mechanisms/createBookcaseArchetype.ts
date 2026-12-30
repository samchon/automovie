import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** An open bookcase on a base board, whose shelves share the height above it. */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  return AutoMovieArchetypeStorage.create(
    { ...params, kind: "bookcase" },
    seed,
  ) as IAutoMovieModelDeclaration<
    AutoMovieArchetypeBookcase.Affordance,
    AutoMovieArchetypeStorage.Dimension
  >;
}
