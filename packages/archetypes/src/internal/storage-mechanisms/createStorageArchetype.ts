import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { createBookcaseArchetype } from "./createBookcaseArchetype";
import { createDrawerUnitArchetype } from "./createDrawerUnitArchetype";
import { createHingedCabinetArchetype } from "./createHingedCabinetArchetype";

/** A saved wardrobe, chest, filing cabinet, locker or bookcase. */
export function createStorageArchetype(
  params: AutoMovieArchetypeStorage.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeStorage.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  switch (params.kind) {
    case "bookcase":
      return createBookcaseArchetype(params, seed);
    case "chest":
    case "filingCabinet":
      return createDrawerUnitArchetype(params, seed);
    case "locker":
    case "wardrobe":
    default:
      return createHingedCabinetArchetype(params, seed);
  }
}
