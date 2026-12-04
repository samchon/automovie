import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeEquineGaitedProfile } from "../../../animals/AutoMovieArchetypeEquineGaitedProfile";

import { tableEquineGaitedProfileArchetype } from "./tableEquineGaitedProfileArchetype";

/**
 * Give the horse the gaited cohort's height band and names and the breed's
 * gaits (`table`); the body, girth and mass laws stay the horse's.
 */
export function shapeEquineGaitedProfileArchetype(
  base: AutoMovieArchetypeEquine.IProfile,
  breed: AutoMovieArchetypeEquineGaitedProfile.Breed,
): AutoMovieArchetypeEquine.IProfile {
  return {
    ...base,
    table: tableEquineGaitedProfileArchetype(breed),
    names: {
      saddle: "gaited saddle horse",
      harness: "gaited driving horse",
      both: "gaited postilion horse",
      pack: "gaited pack horse",
      bare: "untacked gaited horse",
    },
    bands: {
      ...base.bands,
      withersHeight: AutoMovieArchetypeBand.metres(1.42, 1.63, BAND),
    },
  };
}

/*
   * The band's provenance.
   */
const BAND: string =
  "the usual 1.42 to 1.63 m of the Tennessee Walking Horse, racking horse, Missouri Fox Trotter, Peruvian Paso and Paso Fino registries, provisional";
