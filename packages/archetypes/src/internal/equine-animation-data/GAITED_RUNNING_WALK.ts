import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { gaitEquineGaitedProfile } from "./gaitEquineGaitedProfile";
import { rowEquineGaitedProfile } from "./rowEquineGaitedProfile";

/**
 * Running walk (Tennessee Walking Horse): the literature's 2.7 to 4.5 m/s,
 * strides of 0.75 to 0.68 s and hind duty factors 0.58 to 0.52, paired slow
 * with long; the fore stance 0.91 of the hind's (author data); lateral
 * advanced placement 0.222 (author mean). No suspension.
 */
export const GAITED_RUNNING_WALK: AutoMovieArchetypeQuadrupedGait.IGait =
  gaitEquineGaitedProfile(0.222, [
    rowEquineGaitedProfile(2.7, 0.75, 0.58, 0.91),
    rowEquineGaitedProfile(4.5, 0.68, 0.52, 0.91),
  ]);
