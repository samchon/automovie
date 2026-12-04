import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";

import { AutoMovieArchetypeEquineGaitedProfile } from "../../animals/AutoMovieArchetypeEquineGaitedProfile";

import { shape } from "./EquineIcelandicProfile";

import { HorseRecipe } from "../quadruped-anatomy/HorseRecipe";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";

export function createHorseArchetype(
  params: AutoMovieArchetypeHorse.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
    new AutoMovieArchetypeDrawSession(
      HorseRecipe.PROFILE.archetype,
      AutoMovieArchetypeEquine.UNITS,
      seed,
      params,
    );
  const breed: AutoMovieArchetypeEquine.Breed | undefined =
    params.breed === undefined
      ? undefined
      : draw.model("breed", params.breed, {
          warmblood: {},
          icelandic: {},
          walking: {},
          racking: {},
          foxTrotter: {},
          peruvian: {},
          pasoFino: {},
        }).name;
  const profile: AutoMovieArchetypeEquine.IProfile =
    breed === "icelandic"
      ? shape(HorseRecipe.PROFILE)
      : breed === undefined || breed === "warmblood"
        ? HorseRecipe.PROFILE
        : AutoMovieArchetypeEquineGaitedProfile.shape(
            HorseRecipe.PROFILE,
            breed,
          );
  return AutoMovieArchetypeEquine.equid(profile, params, draw);
}
