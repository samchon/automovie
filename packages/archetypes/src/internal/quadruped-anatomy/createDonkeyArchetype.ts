import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import { AutoMovieArchetypeDonkey } from "../../animals/AutoMovieArchetypeDonkey";

/**
 * A donkey with its tack: the horse's build (`AutoMovieArchetypeEquine.equid`)
 * at a donkey's size and proportions, under a riding saddle, in a driving
 * harness or under a pack saddle, with the horse's contacts.
 */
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
