import type { AutoMovieArchetypeEquineGaitedProfile } from "../../animals/equine/AutoMovieArchetypeEquineGaitedProfile";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { GAITED_FOX_TROT } from "./GAITED_FOX_TROT";
import { GAITED_PASO_LLANO } from "./GAITED_PASO_LLANO";
import { GAITED_RACK } from "./GAITED_RACK";
import { GAITED_RUNNING_WALK } from "./GAITED_RUNNING_WALK";

/**
 * Each gaited breed's gait name and gait.
 */
export const GAITED_PROFILE_GAITS: Readonly<
  Record<
    AutoMovieArchetypeEquineGaitedProfile.Breed,
    readonly [
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.IGait,
    ]
  >
> = {
  walking: ["runningWalk", GAITED_RUNNING_WALK],
  racking: ["rack", GAITED_RACK],
  foxTrotter: ["foxTrot", GAITED_FOX_TROT],
  peruvian: ["pasoLlano", GAITED_PASO_LLANO],
  pasoFino: ["pasoCorto", GAITED_FOX_TROT],
};
