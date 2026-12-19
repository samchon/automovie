import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createEquidArchetype } from "../equine-equipment/createEquidArchetype";
import { HORSE_PROFILE } from "../quadruped-anatomy/HORSE_PROFILE";
import { shapeEquineGaitedProfileArchetype } from "./shapeEquineGaitedProfileArchetype";
import { shapeEquineIcelandicProfile } from "./shapeEquineIcelandicProfile";

/** A horse of a cohort with its tack; the warmblood when no breed is given. */
export function createHorseArchetype(
  params: AutoMovieArchetypeHorse.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  const gaited: AutoMovieArchetypeEquine.IProfile =
    shapeEquineGaitedProfileArchetype(HORSE_PROFILE);
  return createEquidArchetype(
    {
      archetype: HORSE_PROFILE.archetype,
      axis: "breed",
      value: params.breed ?? "warmblood",
      profiles: {
        warmblood: HORSE_PROFILE,
        icelandic: shapeEquineIcelandicProfile(HORSE_PROFILE),
        walking: gaited,
        racking: gaited,
        foxTrotter: gaited,
        peruvian: gaited,
        pasoFino: gaited,
      } satisfies Record<
        AutoMovieArchetypeEquine.Breed,
        AutoMovieArchetypeEquine.IProfile
      >,
    },
    params,
    seed,
  );
}
