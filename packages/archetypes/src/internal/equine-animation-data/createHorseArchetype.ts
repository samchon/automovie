import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";


import { shapeEquineIcelandicProfile } from "./shapeEquineIcelandicProfile";

import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";

import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { equidEquineArchetype } from "../equine-equipment/equidEquineArchetype";
import { shapeEquineGaitedProfileArchetype } from "./shapeEquineGaitedProfileArchetype";

/**
 * A horse with its tack: a coarse body of one bar per bone, under a riding
 * saddle with stirrups, reins and a lead rope, in a driving harness, under a
 * pack saddle with a lead rope, or without tack.
 */
export function createHorseArchetype(
  params: AutoMovieArchetypeHorse.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
    new AutoMovieArchetypeDrawSession(
      HORSE_PROFILE.archetype,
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
      ? shapeEquineIcelandicProfile(HORSE_PROFILE)
      : breed === undefined || breed === "warmblood"
        ? HORSE_PROFILE
        : shapeEquineGaitedProfileArchetype(
            HORSE_PROFILE,
            breed,
          );
  return equidEquineArchetype(profile, params, draw);
}
