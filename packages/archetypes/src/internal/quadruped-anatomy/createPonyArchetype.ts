import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import * as PonyRecipe from "./PonyRecipe";

import { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";

export function createPonyArchetype(
  params: AutoMovieArchetypePony.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
      PonyRecipe.ARCHETYPE,
      AutoMovieArchetypeEquine.UNITS,
      seed,
      params,
    );
  const breed: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypePony.Breed,
    AutoMovieArchetypeEquine.Dimension
  > = draw.model<AutoMovieArchetypePony.Breed>(
    "breed",
    params.breed,
    PonyRecipe.MEASURES,
  );
  return AutoMovieArchetypeEquine.equid(
    PonyRecipe.profile(breed.name!, breed.figures),
    params,
    draw,
  );
}
