import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { createStorageArchetype } from "./createStorageArchetype";

/** An open bookcase on a base board, whose shelves share the height above it. */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  // Its form gives it no other contact than those of this door.
  return createStorageArchetype(
    { ...params, kind: "bookcase" },
    seed,
  ) as IAutoMovieModelDeclaration<
    AutoMovieArchetypeBookcase.Affordance,
    AutoMovieArchetypeStorage.Dimension
  >;
}
