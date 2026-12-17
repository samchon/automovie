import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeEquineGaitedProfile } from "../../animals/equine/AutoMovieArchetypeEquineGaitedProfile";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { GAITED_PROFILE_GAITS } from "./GAITED_PROFILE_GAITS";

/** A breed's table: the ordinary horse's, with its ambling gait explicit-only. */
export function tableEquineGaitedProfileArchetype(
  breed: AutoMovieArchetypeEquineGaitedProfile.Breed,
): AutoMovieArchetypeQuadrupedGait.ITable {
  const [name, entry] = GAITED_PROFILE_GAITS[breed];
  return {
    ...EQUINE_GAIT_TABLE,
    explicit: [...(EQUINE_GAIT_TABLE.explicit ?? []), name],
    gaits: { ...EQUINE_GAIT_TABLE.gaits, [name]: entry },
  };
}
