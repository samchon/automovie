import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import { createClothesHangerArchetype } from "./createClothesHangerArchetype";
import { createGarmentRackArchetype } from "./createGarmentRackArchetype";

/** A clothes hanger or a freestanding garment rack. */
export function createGarmentStorageArchetype(
  params: AutoMovieArchetypeGarmentStorage.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGarmentStorage.Affordance,
  AutoMovieArchetypeGarmentStorage.Dimension
> {
  return params.kind === "clothesHanger"
    ? createClothesHangerArchetype(params, seed)
    : createGarmentRackArchetype(params, seed);
}
