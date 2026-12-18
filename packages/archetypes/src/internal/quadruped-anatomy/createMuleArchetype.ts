import type { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createEquidArchetype } from "../equine-equipment/createEquidArchetype";
import { MULE_RECIPE_ARCHETYPE } from "./MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_MEASURES } from "./MULE_RECIPE_MEASURES";
import { profileMuleRecipe } from "./profileMuleRecipe";

/** A mule of a sex with its tack; the seed draws the sex when none is given. */
export function createMuleArchetype(
  params: AutoMovieArchetypeMule.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  return createEquidArchetype(
    {
      archetype: MULE_RECIPE_ARCHETYPE,
      axis: "sex",
      value: params.sex,
      profiles: {
        female: profileMuleRecipe(MULE_RECIPE_MEASURES.female, "female"),
        male: profileMuleRecipe(MULE_RECIPE_MEASURES.male, "male"),
      },
    },
    params,
    seed,
  );
}
