import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypePony } from "../../models/animals/equine/AutoMovieArchetypePony";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createEquidArchetype } from "../equine-equipment/createEquidArchetype";
import { PONY_RECIPE_ARCHETYPE } from "./PONY_RECIPE_ARCHETYPE";
import { PONY_RECIPE_MEASURES } from "./PONY_RECIPE_MEASURES";
import { profilePonyRecipe } from "./profilePonyRecipe";

/** A pony of a breed with its tack; the seed draws the breed when none is given. */
export function createPonyArchetype(
  params: AutoMovieArchetypePony.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  return createEquidArchetype(
    {
      archetype: PONY_RECIPE_ARCHETYPE,
      axis: "breed",
      value: params.breed,
      profiles: Object.fromEntries(
        (
          Object.keys(PONY_RECIPE_MEASURES) as AutoMovieArchetypePony.Breed[]
        ).map((breed) => [
          breed,
          profilePonyRecipe(breed, PONY_RECIPE_MEASURES[breed]),
        ]),
      ),
    },
    params,
    seed,
  );
}
