import type { AutoMovieArchetypeQuadrupedEars } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEars";
import { EQUINE_EAR_PROFILES_DONKEY } from "./EQUINE_EAR_PROFILES_DONKEY";
import { profileEquineEarProfiles } from "./profileEquineEarProfiles";

/** The male Halari ear reference at the current donkey's height. */
export function donkeyEquineEarProfiles(): AutoMovieArchetypeQuadrupedEars.IProfile {
  return profileEquineEarProfiles(
    EQUINE_EAR_PROFILES_DONKEY.withers,
    EQUINE_EAR_PROFILES_DONKEY.length,
    EQUINE_EAR_PROFILES_DONKEY.width,
  );
}
