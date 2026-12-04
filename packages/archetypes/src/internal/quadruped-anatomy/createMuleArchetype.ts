import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import * as MuleRecipe from "./MuleRecipe";

import { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";

/**
 * A mule with its tack: the horse's build (`AutoMovieArchetypeEquine.equid`) at
 * a mule's size, under a riding saddle, in a driving harness or under a pack
 * saddle, with the horse's contacts.
 */
export function createMuleArchetype(
  params: AutoMovieArchetypeMule.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
      MuleRecipe.ARCHETYPE,
      AutoMovieArchetypeEquine.UNITS,
      seed,
      params,
    );
  const sex: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeMule.Sex,
    AutoMovieArchetypeEquine.Dimension
  > = draw.model<AutoMovieArchetypeMule.Sex>(
    "sex",
    params.sex,
    MuleRecipe.MEASURES,
  );
  return AutoMovieArchetypeEquine.equid(
    MuleRecipe.profile(sex.figures, sex.name!),
    params,
    draw,
  );
}
