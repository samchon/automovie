import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import { profileMuleRecipe } from "./profileMuleRecipe";

import type { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";

/**
 * A mule sex's profile: unchanged read body/mass and explicitly transferred ear
 * plates.
 */
export function profileMuleArchetype(
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
  >,
  sex: AutoMovieArchetypeMule.Sex = "female",
): AutoMovieArchetypeEquine.IProfile {
  return profileMuleRecipe(figures, sex);
}
