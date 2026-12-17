import type { AutoMovieArchetypeQuadrupedEars } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEars";
import { EQUINE_EAR_PROFILES_DONKEY } from "./EQUINE_EAR_PROFILES_DONKEY";
import { EQUINE_EAR_PROFILES_HORSE } from "./EQUINE_EAR_PROFILES_HORSE";
import { profileEquineEarProfiles } from "./profileEquineEarProfiles";

/**
 * The Campolina ear length over its own withers height, with a transferred
 * breadth.
 */
export function horseEquineEarProfiles(): AutoMovieArchetypeQuadrupedEars.IProfile {
  const count: number = EQUINE_EAR_PROFILES_HORSE.males +
    EQUINE_EAR_PROFILES_HORSE.females;
  const height: number =
    (EQUINE_EAR_PROFILES_HORSE.males * EQUINE_EAR_PROFILES_HORSE.withers[0] +
      EQUINE_EAR_PROFILES_HORSE.females * EQUINE_EAR_PROFILES_HORSE.withers[1]) /
    count;
  const length: number =
    (EQUINE_EAR_PROFILES_HORSE.males * EQUINE_EAR_PROFILES_HORSE.length[0] +
      EQUINE_EAR_PROFILES_HORSE.females * EQUINE_EAR_PROFILES_HORSE.length[1]) /
      count;
  return profileEquineEarProfiles(
    height,
    length,
    (length * EQUINE_EAR_PROFILES_DONKEY.width) / EQUINE_EAR_PROFILES_DONKEY.length,
    {
      x: 0.3,
      y: 1,
      z: 0.1,
    },
  );
}
