import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * Give the horse the ambling cohort's height band and names; the body, girth
 * and mass laws stay the horse's.
 */
export function shapeEquineGaitedProfileArchetype(
  base: AutoMovieArchetypeEquine.IProfile,
): AutoMovieArchetypeEquine.IProfile {
  return {
    ...base,
    names: {
      saddle: "gaited saddle horse",
      harness: "gaited driving horse",
      both: "gaited postilion horse",
      pack: "gaited pack horse",
      bare: "untacked gaited horse",
    },
    bands: {
      ...base.bands,
      withersHeight: AutoMovieArchetypeBand.metres(
        1.42,
        1.63,
        "the usual 1.42 to 1.63 m of the Tennessee Walking Horse, racking horse, Missouri Fox Trotter, Peruvian Paso and Paso Fino registries, provisional",
      ),
    },
  };
}
