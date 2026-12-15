import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { gaitEquineGaitedProfile } from "./gaitEquineGaitedProfile";
import { rowEquineGaitedProfile } from "./rowEquineGaitedProfile";

/**
 * Fox trot (Missouri Fox Trotter): stride 0.62 s and fore-to-hind stance 0.86
 * (author data, Table S7) over the discussion's 3.0 to 3.7 m/s; lateral
 * advanced placement 0.384, diagonal couplets. The hind duty factor 0.623 is
 * derived: the supports' mean limb count, 2 x 0.628 diagonal + 3 x 0.344
 * tripedal + 1 x 0.028 single, equals twice the fore and hind duty factors'
 * sum.
 */
export const GAITED_FOX_TROT: AutoMovieArchetypeQuadrupedGait.IGait =
  gaitEquineGaitedProfile(0.384, [
    rowEquineGaitedProfile(3.0, 0.62, 0.623, 0.86),
    rowEquineGaitedProfile(3.7, 0.62, 0.623, 0.86),
  ]);
