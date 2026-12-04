import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import * as MuleRecipe from "./MuleRecipe";

import type { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";

export function profileMuleArchetype(
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
  >,
  sex: AutoMovieArchetypeMule.Sex = "female",
): AutoMovieArchetypeEquine.IProfile {
  return MuleRecipe.profile(figures, sex);
}
