import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { gaitEquineGaitedProfile } from "./gaitEquineGaitedProfile";
import { rowEquineGaitedProfile } from "./rowEquineGaitedProfile";

/**
 * Paso llano (Peruvian Paso): two measured horses, Table S2: 2.93 m/s, hind
 * stance 0.565 of the stride and fore 0.84 of the hind; 3.42 m/s, stride 0.57
 * s, hind 0.553 and fore 0.89; the first horse's stride is the authors' 0.58
 * s mean. Lateral advanced placement 0.231, the two horses' mean. No
 * suspension.
 */
export const GAITED_PASO_LLANO: AutoMovieArchetypeQuadrupedGait.IGait =
  gaitEquineGaitedProfile(0.231, [
    rowEquineGaitedProfile(2.93, 0.58, 0.565, 0.84),
    rowEquineGaitedProfile(3.42, 0.57, 0.553, 0.89),
  ]);
