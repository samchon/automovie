import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import { AutoMovieArchetypeDonkey } from "../../animals/AutoMovieArchetypeDonkey";

export function createDonkeyArchetype(
  params: AutoMovieArchetypeEquine.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  return AutoMovieArchetypeEquine.equid(
    AutoMovieArchetypeDonkey.PROFILE,
    params,
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
      AutoMovieArchetypeDonkey.ARCHETYPE,
      AutoMovieArchetypeEquine.UNITS,
      seed,
      params,
    ),
  );
}
